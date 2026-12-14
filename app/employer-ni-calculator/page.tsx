import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { EmployerNiCalculator } from '@/components/calculators/EmployerNiCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateEmployerNiPayroll,
  NI_CATEGORY_METADATA,
  type EmployerNiPayrollResult,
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

const spec = KEYWORD_MAP['employer-ni'];
const config = getTaxYearConfig('2026-27');

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-verified 2026/27 Employer NI examples for SSR tables, worked examples, and <noscript>
const WORKED_SINGLE_35K = calculateEmployerNiPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: 'Standard employee',
      grossPayPeriodPence: 35_000_00,
      employeeCount: 1,
      category: 'A',
      employmentType: 'standard',
      isDirector: false,
      salarySacrificePeriodPence: 0,
    },
  ],
  applyEmploymentAllowance: false,
  isSoleDirectorCompany: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_TEAM_5X30K_EA = calculateEmployerNiPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: 'Team of 5 staff',
      grossPayPeriodPence: 30_000_00,
      employeeCount: 5,
      category: 'A',
      employmentType: 'standard',
      isDirector: false,
      salarySacrificePeriodPence: 0,
    },
  ],
  applyEmploymentAllowance: true,
  isSoleDirectorCompany: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_SOLE_DIRECTOR = calculateEmployerNiPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: 'Sole company director',
      grossPayPeriodPence: 12_570_00,
      employeeCount: 1,
      category: 'A',
      employmentType: 'director',
      isDirector: true,
      salarySacrificePeriodPence: 0,
    },
  ],
  applyEmploymentAllowance: true,
  isSoleDirectorCompany: true,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_APPRENTICE_H = calculateEmployerNiPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: 'Apprentice under 25',
      grossPayPeriodPence: 28_000_00,
      employeeCount: 1,
      category: 'H',
      employmentType: 'standard',
      isDirector: false,
      salarySacrificePeriodPence: 0,
    },
  ],
  applyEmploymentAllowance: false,
  isSoleDirectorCompany: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_SACRIFICE_45K = calculateEmployerNiPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: 'Employee with £5k sacrifice',
      grossPayPeriodPence: 45_000_00,
      employeeCount: 1,
      category: 'A',
      employmentType: 'standard',
      isDirector: false,
      salarySacrificePeriodPence: 5_000_00,
    },
  ],
  applyEmploymentAllowance: false,
  isSoleDirectorCompany: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_LEVY_3_5M = calculateEmployerNiPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: '70 staff @ £50,000',
      grossPayPeriodPence: 50_000_00,
      employeeCount: 70,
      category: 'A',
      employmentType: 'standard',
      isDirector: false,
      salarySacrificePeriodPence: 0,
    },
  ],
  applyEmploymentAllowance: true,
  isSoleDirectorCompany: false,
  includeApprenticeshipLevy: true,
  config,
});

// Strictly uses ONLY the 4 supplied question keywords
const ERNI_FAQS: FaqItem[] = [
  {
    question: 'How to calculate employers NI?',
    answer: `For standard Category A employees in 2026/27, take gross pay minus any contractual salary sacrifice, subtract the £5,000 annual Secondary Threshold (£417/month or £96/week), and multiply the remainder by 15%. Sum the liability across all staff and deduct up to £10,500/year if your business is eligible for the Employment Allowance.`,
  },
  {
    question: 'How do I calculate employers NI contributions?',
    answer: `Use our employer NI contributions calculator above by entering employee pay, headcount (or adding multiple role groups), pay frequency, and each employee’s NI category letter (A–Z). Tick the Employment Allowance box to apply the £10,500/year relief (excluding single-director companies), and include salary sacrifice or the 0.5% Apprenticeship Levy if your annual payroll exceeds £3,000,000.`,
  },
  {
    question: 'How is employers NI calculated?',
    answer: `UK Employer Secondary Class 1 National Insurance is assessed per employee per pay period—or on an annualised basis for company directors—with no upper cap on standard categories. Categories A, B, C, and J pay 15% on all earnings above £5,000/year, whereas under-21s (M, Z), apprentices under 25 (H), and armed forces veterans in Year 1 (V) pay 0% up to £50,270 and 15% above.`,
  },
  {
    question: 'How to calculate employer NI?',
    answer: `On a single £35,000 Category A employee in 2026/27, subtract £5,000 to leave £30,000 chargeable pay and multiply by 15%, giving ${formatPenceAsGbp(WORKED_SINGLE_35K.totalAnnualEmployerNiAfterAllowancePence)}/year (${formatPenceAsGbp(WORKED_SINGLE_35K.monthlyEmployerNiDuePence)}/month). Across 5 employees earning £30,000 each, gross Employer NI is ${formatPenceAsGbp(WORKED_TEAM_5X30K_EA.totalAnnualEmployerNiBeforeAllowancePence)} minus £10,500.00 Employment Allowance, leaving ${formatPenceAsGbp(WORKED_TEAM_5X30K_EA.totalAnnualEmployerNiAfterAllowancePence)} due.`,
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Tax & National Insurance Calculators', url: '/tax-calculators/' as const },
  { name: 'Employer NI Calculator', url: '/employer-ni-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Employment Cost Calculator',
    href: '/employment-cost-calculator/' as const,
    summary: 'Combine gross salary, 15% Employer NI, and workplace pension into total hiring cost.',
  },
  {
    name: 'National Insurance Calculator',
    href: '/national-insurance-calculator/' as const,
    summary: 'Compare Class 1 Employee, Class 4 & 2 Self-Employed, and Voluntary Class 3 NI.',
  },
  {
    name: 'Salary Sacrifice Calculator',
    href: '/salary-sacrifice-calculator/' as const,
    summary: 'Model pension and low-BIK EV salary sacrifice NI savings for employers and staff.',
  },
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Check employee net pay after PAYE Income Tax, 8%/2% Class 1 NI, and student loans.',
  },
];

const OFFICIAL_ERNI_SOURCES = [
  {
    label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
    url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  },
  {
    label: 'GOV.UK: National Insurance rates and letters',
    url: 'https://www.gov.uk/national-insurance-rates-letters',
  },
  {
    label: 'GOV.UK: Claiming Employment Allowance',
    url: 'https://www.gov.uk/claim-employment-allowance',
  },
  {
    label: 'GOV.UK: National Insurance for company directors',
    url: 'https://www.gov.uk/employee-directors',
  },
  {
    label: 'GOV.UK: Pay Apprenticeship Levy',
    url: 'https://www.gov.uk/guidance/pay-apprenticeship-levy',
  },
  {
    label: 'GOV.UK: Pay employers PAYE and National Insurance',
    url: 'https://www.gov.uk/pay-paye-tax',
  },
];

const EMPLOYER_THRESHOLD_ROWS = [
  {
    name: 'Secondary Threshold (ST — Categories A, B, C, J)',
    weekly: '£96',
    fortnightly: '£192',
    monthly: '£417',
    annual: '£5,000',
    rule: '15% Employer NI on all pay above ST (no upper cap)',
  },
  {
    name: 'Upper Secondary Threshold (UST — M, H, V, Z)',
    weekly: '£967',
    fortnightly: '£1,934',
    monthly: '£4,189',
    annual: '£50,270',
    rule: '0% Employer NI up to UST, 15% on pay above UST',
  },
  {
    name: 'Lower Earnings Limit (LEL — State Pension credit)',
    weekly: '£129',
    fortnightly: '£258',
    monthly: '£559',
    annual: '£6,708',
    rule: 'Employee State Pension & SMP floor (Employer NI triggers earlier at £5,000)',
  },
  {
    name: 'Employee Primary Threshold (PT — Employee NI start)',
    weekly: '£242',
    fortnightly: '£484',
    monthly: '£1,048',
    annual: '£12,570',
    rule: '8% Employee NI above PT (2% above £50,270 UEL)',
  },
  {
    name: 'Employment Allowance (Eligible Employers)',
    weekly: '—',
    fortnightly: '—',
    monthly: '—',
    annual: '£10,500',
    rule: 'Annual payroll offset (excludes single-director companies)',
  },
  {
    name: 'Apprenticeship Levy Threshold & Allowance',
    weekly: '—',
    fortnightly: '—',
    monthly: '—',
    annual: '£3,000,000',
    rule: '0.5% on annual UK pay bill above £3m (£15,000 levy allowance)',
  },
];

const CATEGORY_LETTERS_ORDER: NiCategoryLetter[] = ['A', 'B', 'C', 'H', 'J', 'M', 'V', 'Z'];

function DefaultEmployerNiFallback({ result }: { result: EmployerNiPayrollResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 Employer Class 1 NI illustration (£35,000 annual salary, Category A)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Annual gross pay</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.totalAnnualGrossPayrollBeforeSacrificePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Secondary Threshold</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            £5,000.00
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Annual Employer NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.totalAnnualEmployerNiAfterAllowancePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Monthly Employer NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.monthlyEmployerNiDuePence)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function EmployerNiCalculatorPage() {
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
          buildFaqSchema(ERNI_FAQS),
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

      {/* Header, Single H1 & Detailed Pre-Calculator UK Guide (>=300 words) */}
      <header className="mb-4 sm:mb-6">
        <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
          Last reviewed: 6 April 2026 · UK Tax Year 2026/27 (6 April 2026 – 5 April 2027)
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
          {spec.h1}
        </h1>
        <CollapsibleIntro className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
          <p>
            Use this free UK{' '}
            <strong className="font-semibold text-[#172033]">employers NI calculator</strong> to{' '}
            <strong className="font-semibold text-[#172033]">calculate employers NI</strong> for the
            2026/27 tax year (6 April 2026 to 5 April 2027). Built as an accurate{' '}
            <strong className="font-semibold text-[#172033]">employer NI calculator</strong> for UK
            employers, finance teams, and company directors, this tool calculates Secondary Class 1
            National Insurance at <strong className="font-semibold text-[#172033]">15%</strong> on
            employee earnings above the{' '}
            <strong className="font-semibold text-[#172033]">£5,000 Secondary Threshold</strong>{' '}
            (£417 per month or £96 per week) with no upper earnings cap on standard Category A, B, C,
            and J staff.
          </p>
          <p>
            Whether you need an{' '}
            <strong className="font-semibold text-[#172033]">NI employer calculator</strong> for one
            new hire or a{' '}
            <strong className="font-semibold text-[#172033]">
              employer NI contributions calculator
            </strong>{' '}
            spanning multiple pay bands, you can switch between single-role headcount scaling and a
            full multi-staff payroll list. Every calculation models all eight HMRC category letters,
            applying <strong className="font-semibold text-[#172033]">0% Employer NI</strong> up to
            the <strong className="font-semibold text-[#172033]">£50,270</strong> Upper Secondary
            Threshold for employees under age 21 (Categories M and Z), qualifying apprentices under
            age 25 (Category H), and qualifying armed forces veterans in their first 12 months of
            civilian work (Category V).
          </p>
          <p>
            You can also apply the{' '}
            <strong className="font-semibold text-[#172033]">£10,500 Employment Allowance</strong>{' '}
            across total annual payroll, verify whether single-director exclusion rules block a
            claim, compare corresponding Employee Class 1 NI deductions, measure 15% Employer NI
            savings from contractual salary sacrifice, and add the{' '}
            <strong className="font-semibold text-[#172033]">0.5% Apprenticeship Levy</strong> for
            annual pay bills above £3,000,000.
          </p>
          <p>
            Unlike standard PAYE employees assessed separately in each weekly, fortnightly, or
            monthly pay run, company directors are assessed using an annual earnings period against
            the full £5,000 threshold, and HMRC requires monthly PAYE and National Insurance
            remittances by the 22nd of the following tax month (or the 19th by post). Need employer
            auto-enrolment pension costs alongside NI? Open our{' '}
            <Link
              href="/employment-cost-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              UK Employment Cost Calculator
            </Link>
            , or check full staff PAYE deductions with our{' '}
            <Link
              href="/take-home-pay-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              Take-Home Pay Calculator
            </Link>
            .
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="Employers NI calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit payroll inputs live. Default 2026/27 Employer Class 1
              NI summary (£35,000 annual salary, Category A, no Employment Allowance):
            </p>
            <p className="mt-1 text-[#475569]">
              Chargeable above £5,000 Secondary Threshold: £30,000.00 · Annual Employer NI (15%):{' '}
              {formatPenceAsGbp(WORKED_SINGLE_35K.totalAnnualEmployerNiAfterAllowancePence)} (
              {formatPenceAsGbp(WORKED_SINGLE_35K.monthlyEmployerNiDuePence)}/month) · 5 × £30,000
              with £10,500 Employment Allowance:{' '}
              {formatPenceAsGbp(WORKED_TEAM_5X30K_EA.totalAnnualEmployerNiAfterAllowancePence)}/year.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultEmployerNiFallback result={WORKED_SINGLE_35K} />}>
          <EmployerNiCalculator />
        </Suspense>
      </section>

      {/* Section: 2026/27 Thresholds Table */}
      <section aria-labelledby="erni-thresholds-heading" className="mt-12">
        <h2 id="erni-thresholds-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK Employer National Insurance Thresholds &amp; Rates
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Verified HMRC 2026/27 statutory thresholds governing Employer Secondary Class 1 NI, the
          Employee Primary Threshold, Employment Allowance, and Apprenticeship Levy:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Official 2026/27 UK Employer NI Thresholds (6 April 2026 – 5 April 2027)
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Threshold / Statutory Rule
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
                  2026/27 Employer Rule
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {EMPLOYER_THRESHOLD_ROWS.map((row) => (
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
                  <td className="px-4 py-2.5 text-xs text-[#475569]">{row.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section: Category Letters A-Z */}
      <section aria-labelledby="erni-categories-heading" className="mt-12">
        <h2 id="erni-categories-heading" className="text-2xl font-bold text-[#172033]">
          Employer NI Category Letters &amp; 0% Upper Secondary Reliefs
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Each employee’s NI category letter determines whether Employer NI begins at the{' '}
          <strong className="text-[#172033]">£5,000 Secondary Threshold</strong> or enjoys{' '}
          <strong className="text-[#172033]">0% relief up to the £50,270 UST</strong>. Notice that
          employees over State Pension age (Category C) pay 0% Employee NI, yet the employer must
          still pay 15% Employer NI above £5,000.
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              2026/27 HMRC Class 1 Category Letters (Employer &amp; Employee Rates)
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
                  Employer NI Rate (2026/27)
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Employee NI Rate (2026/27)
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
                    <td className="px-4 py-2.5 font-medium">{meta.employerSummary}</td>
                    <td className="px-4 py-2.5 text-xs text-[#475569]">{meta.employeeSummary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section: Employment Allowance, Directors & Apprenticeship Levy */}
      <section
        aria-labelledby="erni-rules-heading"
        className="mt-12 grid gap-8 lg:grid-cols-12"
      >
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6">
          <h2 id="erni-rules-heading" className="text-xl font-bold text-[#172033]">
            Employment Allowance (£10,500) &amp; Sole-Director Rules
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            Who Can Claim the £10,500 Annual Payroll Offset?
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            For 2026/27, eligible UK businesses and charities can reduce their Employer Class 1 NI
            bill by up to <strong className="text-[#172033]">£10,500 per tax year</strong> across
            total payroll (claimed once via your RTI Employer Payment Summary). The former
            £100,000 prior-year NI liability cap was abolished from April 2025, allowing larger
            eligible employers to claim alongside SMEs.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#006B4E]">
            Single-Director Company Exclusion &amp; Connected Companies
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            You <strong className="text-[#172033]">cannot</strong> claim Employment Allowance if you
            are a limited company with only one director who earns above the £5,000 Secondary
            Threshold and no other employees earning above £5,000. Connected companies under common
            control share one £10,500 allowance across the group, and most public sector bodies are
            excluded.
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Director Annual NI, Apprenticeship Levy &amp; RTI Deadlines
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            Company Director Annual Earnings Period
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Unlike standard staff assessed per pay period, company directors use an{' '}
            <strong className="text-[#172033]">annual earnings period</strong> against the full
            £5,000 Secondary Threshold—preventing Employer NI from being distorted by lumpy bonuses
            or directors’ fee schedules.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#006B4E]">
            Apprenticeship Levy (0.5%) &amp; Monthly HMRC Remittances
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Employers with an annual UK pay bill exceeding{' '}
            <strong className="text-[#172033]">£3,000,000</strong> pay a{' '}
            <strong className="text-[#172033]">0.5% Apprenticeship Levy</strong> offset by a £15,000
            annual levy allowance (meaning 0.5% applies strictly to payroll above £3m). Report Class
            1 Employer NI and Levy via Real Time Information (FPS/EPS) and pay HMRC by the{' '}
            <strong className="text-[#172033]">22nd</strong> of the following tax month (19th by
            post), issuing employee P60s after 5 April.
          </p>
        </div>
      </section>

      {/* Section: Secondary Threshold vs LEL & Salary Sacrifice */}
      <section className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            £5,000 Secondary Threshold vs £6,708 Lower Earnings Limit
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            In 2026/27, Employer NI starts earlier than Employee NI and earlier than the State Pension
            credit floor:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#475569]">
            <li>
              <strong className="text-[#172033]">£5,000/yr (£96/wk, £417/mo):</strong> Employer
              Secondary Threshold — 15% Employer NI starts here on Categories A, B, C, and J.
            </li>
            <li>
              <strong className="text-[#172033]">£6,708/yr (£129/wk, £559/mo):</strong> Lower
              Earnings Limit — minimum earnings for employee State Pension credits and Statutory
              Maternity Pay.
            </li>
            <li>
              <strong className="text-[#172033]">£12,570/yr (£242/wk, £1,048/mo):</strong> Employee
              Primary Threshold — 8% Employee NI starts here.
            </li>
          </ul>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Saving 15% Employer NI via Salary Sacrifice
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Because contractual salary sacrifice lowers gross NI-able pay before payroll NI is
            assessed, every £1,000 an employee sacrifices into a pension or low-emission EV scheme
            saves your business <strong className="text-[#172033]">£150.00</strong> in Secondary
            Class 1 Employer NI (plus 8% or 2% Employee NI for the employee).
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Always ensure post-sacrifice hourly pay stays at or above the April 2026 National Living
            Wage (£12.71/hour for age 21+). Explore pension &amp; EV savings in our{' '}
            <Link href="/salary-sacrifice-calculator/" className="text-[#005EB8] underline">
              Salary Sacrifice Calculator
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Section: Engine-Computed Worked Examples */}
      <section aria-labelledby="erni-examples-heading" className="mt-12">
        <h2 id="erni-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Employer NI Worked Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          All figures below are computed directly by our 2026/27 UK Employer NI payroll engine:
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 1 · 1 Employee @ £35,000 (Cat A)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_SINGLE_35K.totalAnnualEmployerNiAfterAllowancePence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              (£35,000 − £5,000 ST) × 15% ={' '}
              {formatPenceAsGbp(WORKED_SINGLE_35K.totalAnnualEmployerNiAfterAllowancePence)} (
              {formatPenceAsGbp(WORKED_SINGLE_35K.monthlyEmployerNiDuePence)}/mo ·{' '}
              {formatPercent(WORKED_SINGLE_35K.effectiveEmployerNiAfterAllowanceRate)} eff. rate).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 2 · 5 Staff @ £30,000 (+ £10.5k EA)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_TEAM_5X30K_EA.totalAnnualEmployerNiAfterAllowancePence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              5 × £25,000 × 15% ={' '}
              {formatPenceAsGbp(WORKED_TEAM_5X30K_EA.totalAnnualEmployerNiBeforeAllowancePence)}{' '}
              gross, minus £10,500.00 Employment Allowance ={' '}
              {formatPenceAsGbp(WORKED_TEAM_5X30K_EA.totalAnnualEmployerNiAfterAllowancePence)} (
              {formatPenceAsGbp(WORKED_TEAM_5X30K_EA.monthlyEmployerNiDuePence)}/mo).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 3 · Sole Director @ £12,570
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_SOLE_DIRECTOR.totalAnnualEmployerNiAfterAllowancePence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              (£12,570 − £5,000) × 15% ={' '}
              {formatPenceAsGbp(WORKED_SOLE_DIRECTOR.totalAnnualEmployerNiAfterAllowancePence)}.
              £0 Employee NI, and sole-director companies cannot claim Employment Allowance.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 4 · Apprentice Under 25 @ £28,000 (Cat H)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_APPRENTICE_H.totalAnnualEmployerNiAfterAllowancePence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Category H pays 0% Employer NI up to the £50,270 UST. Employee still pays{' '}
              {formatPenceAsGbp(WORKED_APPRENTICE_H.totalAnnualEmployeeNiPence)}/yr Class 1 NI.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 5 · £45,000 + £5,000 Salary Sacrifice
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_SACRIFICE_45K.totalAnnualEmployerNiAfterAllowancePence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              NI-able pay drops to £40,000, cutting Employer NI from £6,000.00 to{' '}
              {formatPenceAsGbp(WORKED_SACRIFICE_45K.totalAnnualEmployerNiAfterAllowancePence)} (a{' '}
              {formatPenceAsGbp(WORKED_SACRIFICE_45K.totalAnnualEmployerNiSavedBySacrificePence)}{' '}
              employer saving).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 6 · £3.5m Payroll (+ EA &amp; Levy)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_LEVY_3_5M.totalAnnualEmployerStatutoryPayablePence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              {formatPenceAsGbp(WORKED_LEVY_3_5M.totalAnnualEmployerNiAfterAllowancePence)} net
              Employer NI (after £10.5k EA) +{' '}
              {formatPenceAsGbp(WORKED_LEVY_3_5M.apprenticeshipLevyAnnualPence)} Apprenticeship Levy
              (0.5% on £500k over £3m).
            </p>
          </div>
        </div>
      </section>

      {/* Section: FAQs (Strictly ONLY the 4 supplied question keywords) */}
      <div className="mt-12">
        <FaqSection
          title="Employers NI Calculator Frequently Asked Questions"
          subtitle="Clear 2026/27 answers on calculating UK Employer Secondary Class 1 National Insurance contributions."
          faqs={ERNI_FAQS}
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
          heading="Related UK Payroll & Tax Calculators"
          subtitle="Explore hiring cost, salary sacrifice, and employee take-home pay alongside Employer NI:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="erni-sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="erni-sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government Sources (2026/27)
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            {OFFICIAL_ERNI_SOURCES.map((src) => (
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

      {/* Prominent Estimate Disclaimer */}
      <aside
        aria-label="Calculator estimate disclaimer"
        className="mt-8 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5"
      >
        <p>
          <strong className="text-[#172033]">Estimate Only — Not Tax or Payroll Advice:</strong>{' '}
          Figures from this employers NI calculator are illustrative payroll estimates based on
          verified 2026/27 HMRC Secondary Class 1 rates (15% above £5,000, £10,500 Employment
          Allowance, and 0.5% Apprenticeship Levy over £3,000,000). Connected-company rules, Class
          1A/1B P11D benefits in kind, irregular director bonus schedules, and statutory payment
          recoveries may affect actual PAYE liabilities. Verify payroll submissions with HMRC RTI or
          a qualified payroll specialist or chartered accountant.
        </p>
      </aside>
    </main>
  );
}
