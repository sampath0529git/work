import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { EmployerCostCalculator } from '@/components/calculators/EmployerCostCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateEmploymentCostPayroll,
  type EmploymentCostPayrollResult,
} from '@/lib/calculations/employmentCost';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';
import { getTaxYearConfig } from '@/lib/tax/registry';

const spec = KEYWORD_MAP['employment-cost'];
const config = getTaxYearConfig('2026-27');

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-verified 2026/27 Employer Cost worked examples for SSR rendering and tables
const WORKED_30K_STANDARD = calculateEmploymentCostPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: 'Full-time £30k hire',
      grossPayPeriodPence: 30_000_00,
      employeeCount: 1,
      employmentType: 'full-time',
      category: 'A',
      pensionBasis: 'qualifying-earnings',
      employerPensionPercent: 3,
      employeePensionPercent: 5,
      usePensionSalarySacrifice: false,
    },
  ],
  applyEmploymentAllowance: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_5X30K_TEAM_EA = calculateEmploymentCostPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: '5 × £30k team',
      grossPayPeriodPence: 30_000_00,
      employeeCount: 5,
      employmentType: 'full-time',
      category: 'A',
      pensionBasis: 'qualifying-earnings',
      employerPensionPercent: 3,
      employeePensionPercent: 5,
      usePensionSalarySacrifice: false,
    },
  ],
  applyEmploymentAllowance: true,
  isSoleDirectorCompany: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_45K_SACRIFICE = calculateEmploymentCostPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: '£45k + Salary Sacrifice',
      grossPayPeriodPence: 45_000_00,
      employeeCount: 1,
      employmentType: 'full-time',
      category: 'A',
      pensionBasis: 'total-salary',
      employerPensionPercent: 5,
      employeePensionPercent: 5,
      usePensionSalarySacrifice: true,
      nonTaxableOverheadsAnnualPence: 1_200_00,
    },
  ],
  applyEmploymentAllowance: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_60K_BENEFITS = calculateEmploymentCostPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: '£60k + £5k Bonus + £3k BIK',
      grossPayPeriodPence: 60_000_00,
      annualBonusPence: 5_000_00,
      employeeCount: 1,
      employmentType: 'full-time',
      category: 'A',
      pensionBasis: 'total-salary',
      employerPensionPercent: 5,
      employeePensionPercent: 5,
      usePensionSalarySacrifice: true,
      taxableBenefitsAnnualPence: 3_000_00,
      nonTaxableOverheadsAnnualPence: 1_500_00,
    },
  ],
  applyEmploymentAllowance: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_APPRENTICE_24K = calculateEmploymentCostPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: 'Apprentice under 25 (Cat H)',
      grossPayPeriodPence: 24_000_00,
      employeeCount: 1,
      employmentType: 'full-time',
      category: 'H',
      pensionBasis: 'qualifying-earnings',
      employerPensionPercent: 3,
      employeePensionPercent: 5,
      usePensionSalarySacrifice: false,
    },
  ],
  applyEmploymentAllowance: false,
  includeApprenticeshipLevy: false,
  config,
});

const WORKED_LEVY_3_5M = calculateEmploymentCostPayroll({
  mode: 'single',
  period: 'annual',
  staffGroups: [
    {
      label: '70 staff @ £50k',
      grossPayPeriodPence: 50_000_00,
      employeeCount: 70,
      employmentType: 'full-time',
      category: 'A',
      pensionBasis: 'qualifying-earnings',
      employerPensionPercent: 3,
      employeePensionPercent: 5,
      usePensionSalarySacrifice: false,
    },
  ],
  applyEmploymentAllowance: true,
  isSoleDirectorCompany: false,
  includeApprenticeshipLevy: true,
  config,
});

// Strictly uses ONLY the 2 supplied question keywords
const EC_FAQS: FaqItem[] = [
  {
    question: 'How much do I cost my employer calculator?',
    answer: `Enter your gross annual, monthly, or weekly salary above to see your full employer package: base pay plus 15% Employer Class 1 NI above £5,000, minimum 3% employer workplace pension on qualifying earnings (£6,240–£50,270), and any taxable benefits or overheads. On a £30,000 salary in 2026/27 with minimum pension and no Employment Allowance, total employer cost is ${formatPenceAsGbp(WORKED_30K_STANDARD.totalAnnualCostToEmployerPence)}/year (${formatPenceAsGbp(WORKED_30K_STANDARD.monthlyTotalCostPence)}/month), representing a ${formatPercent(WORKED_30K_STANDARD.onCostPercentageOverGross)} uplift over base salary.`,
  },
  {
    question: 'How much does it cost to employ someone calculator?',
    answer: `In 2026/27, employing a full-time UK staff member costs gross salary plus 15% Employer NI on pay above £5,000, at least 3% employer pension on qualifying earnings (£6,240–£50,270), 15% Class 1A NI on any taxable Benefits in Kind, and non-NI equipment or training overheads. Eligible employers can subtract up to £10,500/year Employment Allowance across payroll—for example, five £30,000 staff cost ${formatPenceAsGbp(WORKED_5X30K_TEAM_EA.totalAnnualCostToEmployerPence)}/year (${formatPenceAsGbp(WORKED_5X30K_TEAM_EA.costPerEmployeeAnnualPence)} each) after full Employment Allowance relief—while annual pay bills over £3,000,000 add a 0.5% Apprenticeship Levy.`,
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Tax & National Insurance Calculators', url: '/tax-calculators/' as const },
  { name: 'Employer Cost Calculator', url: '/employment-cost-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Employer NI Calculator',
    href: '/employer-ni-calculator/' as const,
    summary: 'Focus purely on 15% Secondary Class 1 NI, director rules, and £10,500 Employment Allowance.',
  },
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Check what the employee takes home net after PAYE Income Tax, 8%/2% NI, and student loans.',
  },
  {
    name: 'Salary Sacrifice Calculator',
    href: '/salary-sacrifice-calculator/' as const,
    summary: 'Compare pension and 4% BIK electric car salary exchange tax and 15% Employer NI savings.',
  },
  {
    name: 'National Insurance Calculator',
    href: '/national-insurance-calculator/' as const,
    summary: 'Verify Employee, Employer, Self-Employed Class 4, and Voluntary Class 3 NI thresholds.',
  },
];

const OFFICIAL_EC_SOURCES = [
  {
    label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
    url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  },
  {
    label: 'GOV.UK: Workplace pensions employer contributions',
    url: 'https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay',
  },
  {
    label: 'GOV.UK: Claiming Employment Allowance',
    url: 'https://www.gov.uk/claim-employment-allowance',
  },
  {
    label: 'GOV.UK: National Insurance rates and letters',
    url: 'https://www.gov.uk/national-insurance-rates-letters',
  },
  {
    label: 'GOV.UK: Pay Apprenticeship Levy',
    url: 'https://www.gov.uk/guidance/pay-apprenticeship-levy',
  },
  {
    label: 'GOV.UK: National Minimum Wage and Living Wage rates',
    url: 'https://www.gov.uk/national-minimum-wage-rates',
  },
];

const COST_RULES_ROWS = [
  {
    component: 'Employer Class 1 Secondary NI (Cat A/B/C/J)',
    threshold: '£5,000/yr (£417/mo, £96/wk)',
    rate: '15% above £5,000 (no upper cap)',
    notes: '0% up to £50,270 UST for under-21s (M/Z), apprentices <25 (H), and Year 1 veterans (V)',
  },
  {
    component: 'Auto-Enrolment Workplace Pension',
    threshold: '£6,240–£50,270/yr (£10k trigger)',
    rate: '3% min employer / 5% min employee',
    notes: '8% statutory minimum total on qualifying earnings (£120–£967/wk), or % on total salary',
  },
  {
    component: 'Employment Allowance Offset',
    threshold: 'Once per eligible employer',
    rate: 'Up to £10,500/yr reduction',
    notes: 'Reduces Class 1 Employer NI; excludes sole-director companies with no other staff > £5k',
  },
  {
    component: 'Class 1A Employer NI (Benefits in Kind)',
    threshold: '£0 (full taxable BIK value)',
    rate: '15% on taxable benefits',
    notes: 'Applies to company cars, private medical insurance, and P11D benefits (due July post-year)',
  },
  {
    component: 'Apprenticeship Levy',
    threshold: '£3,000,000 annual pay bill',
    rate: '0.5% above £3,000,000',
    notes: 'Statutorily assessed as 0.5% of total pay bill minus £15,000 annual levy allowance',
  },
];

function DefaultEmployerCostFallback({ result }: { result: EmploymentCostPayrollResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 UK Employer Cost illustration (£30,000 salary, Category A, 3% qualifying
        pension)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Gross annual salary</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.totalAnnualGrossPayBeforeSacrificePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Employer NI (15%)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.totalAnnualNetEmployerClass1NiPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Employer Pension (3%)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.totalAnnualEmployerPensionPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Total Annual Cost</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.totalAnnualCostToEmployerPence)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function EmploymentCostCalculatorPage() {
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
          buildFaqSchema(EC_FAQS),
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

      {/* Header, Single H1 & Pre-Calculator UK Guide (>=300 words) */}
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
            <strong className="font-semibold text-[#172033]">employer cost calculator</strong> to
            work out the true total cost of employing staff during the 2026/27 tax year (6 April
            2026 to 5 April 2027). Designed as a complete{' '}
            <strong className="font-semibold text-[#172033]">cost of employment calculator</strong>{' '}
            and{' '}
            <strong className="font-semibold text-[#172033]">cost to employer calculator</strong>{' '}
            for UK business owners, HR managers, and finance directors, it combines gross salary and
            bonuses with statutory payroll on-costs so you can budget every hire accurately.
          </p>
          <p>
            As an up-to-date{' '}
            <strong className="font-semibold text-[#172033]">employment cost calculator UK</strong>{' '}
            tool, every figure reflects verified 2026/27 HMRC rules: Secondary Class 1 Employer
            National Insurance at <strong className="font-semibold text-[#172033]">15%</strong> on
            earnings above the{' '}
            <strong className="font-semibold text-[#172033]">£5,000 Secondary Threshold</strong>{' '}
            (with 0% relief up to £50,270 for under-21 staff, apprentices under 25, and Year 1
            veterans), plus auto-enrolment workplace pension contributions at a statutory minimum{' '}
            <strong className="font-semibold text-[#172033]">3% employer / 5% employee</strong> on
            qualifying earnings between £6,240 and £50,270.
          </p>
          <p>
            Whether you need an{' '}
            <strong className="font-semibold text-[#172033]">employer cost calculator UK</strong>{' '}
            estimate for a single new hire or a{' '}
            <strong className="font-semibold text-[#172033]">cost to employer calculator UK</strong>{' '}
            budget across multiple departments, you can model full-time, part-time, and company
            director roles, apply the{' '}
            <strong className="font-semibold text-[#172033]">£10,500 Employment Allowance</strong>{' '}
            with sole-director eligibility checks, calculate 15% Employer NI savings from pension
            salary sacrifice, add 15% Class 1A NI on taxable Benefits in Kind, factor in non-NI
            equipment or training overheads, and apply the{' '}
            <strong className="font-semibold text-[#172033]">0.5% Apprenticeship Levy</strong> for
            annual payrolls above £3,000,000.
          </p>
          <p>
            Unlike basic tools, this{' '}
            <strong className="font-semibold text-[#172033]">employment cost calculator</strong>{' '}
            never double-counts sacrificed employee pay. Need to compare employee net take-home pay
            or isolate Secondary Class 1 NI? Visit our{' '}
            <Link
              href="/take-home-pay-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              Take-Home Pay Calculator
            </Link>{' '}
            or dedicated{' '}
            <Link
              href="/employer-ni-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              Employers NI Calculator
            </Link>
            .
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="Employer cost calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit hiring budgets live. Default 2026/27 Employer Cost
              summary (£30,000 salary, Category A, 3% qualifying earnings pension, no EA):
            </p>
            <p className="mt-1 text-[#475569]">
              Gross salary: £30,000.00 · Employer NI (15% over £5,000):{' '}
              {formatPenceAsGbp(WORKED_30K_STANDARD.totalAnnualNetEmployerClass1NiPence)} · Employer
              Pension (3% on £23,760):{' '}
              {formatPenceAsGbp(WORKED_30K_STANDARD.totalAnnualEmployerPensionPence)} · Total Annual
              Cost: {formatPenceAsGbp(WORKED_30K_STANDARD.totalAnnualCostToEmployerPence)} (
              {formatPenceAsGbp(WORKED_30K_STANDARD.monthlyTotalCostPence)}/month).
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultEmployerCostFallback result={WORKED_30K_STANDARD} />}>
          <EmployerCostCalculator />
        </Suspense>
      </section>

      {/* Section: How to Calculate Total Employment Cost & 2026/27 Rates Table */}
      <section aria-labelledby="ec-formula-heading" className="mt-12">
        <h2 id="ec-formula-heading" className="text-2xl font-bold text-[#172033]">
          How to Calculate Total Employment Cost (2026/27 Formula &amp; Rules)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Total annual employment cost equals contractual gross pay (salary plus bonuses), plus net
          Employer Class 1 National Insurance, plus employer workplace pension contributions, plus
          taxable Benefits in Kind and 15% Class 1A NI, plus non-NI overheads and any
          Apprenticeship Levy above £3,000,000:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Official 2026/27 UK Employer Cost Thresholds &amp; Statutory Rates
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Employment Cost Component
                </th>
                <th scope="col" className="px-4 py-2.5">
                  2026/27 Threshold / Band
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Statutory Rate
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Key UK Payroll Rule
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {COST_RULES_ROWS.map((row) => (
                <tr key={row.component}>
                  <td className="px-4 py-2.5 font-semibold">{row.component}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs sm:text-sm">
                    {row.threshold}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-[#006B4E]">
                    {row.rate}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[#475569]">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section: Salary & National Insurance + Workplace Pensions */}
      <section aria-labelledby="ec-ni-heading" className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6">
          <h2 id="ec-ni-heading" className="text-xl font-bold text-[#172033]">
            Salary, Employer National Insurance &amp; Employment Allowance
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            How Employer NI Is Calculated on Salary (15% Above £5,000)
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            For standard Category A, B, C, and J workers in 2026/27, subtract the{' '}
            <strong className="text-[#172033]">£5,000 annual Secondary Threshold</strong> (£417/month,
            £96/week) from gross pay and multiply by <strong className="text-[#172033]">15%</strong>.
            Unlike Employee NI, standard Employer NI has no upper earnings cap. Staff under 21 (M,
            Z), apprentices under 25 (H), and qualifying veterans in Year 1 (V) incur{' '}
            <strong className="text-[#172033]">0% Employer NI</strong> up to £50,270/year.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#006B4E]">
            £10,500 Employment Allowance &amp; Sole-Director Rules
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Eligible UK businesses claim up to{' '}
            <strong className="text-[#172033]">£10,500 per tax year</strong> once across total
            Class 1 Employer NI liabilities. Limited companies where the only employee earning above
            £5,000 is a single director are excluded, and connected companies share one £10,500
            allowance.
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Auto-Enrolment Pension Contributions &amp; Salary Sacrifice
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            Minimum 3% Employer / 5% Employee Rules (£6,240–£50,270)
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Under UK workplace pension rules, eligible jobholders aged 22 to State Pension age
            earning over <strong className="text-[#172033]">£10,000/year</strong> must be
            auto-enrolled. Statutory minimum contributions total{' '}
            <strong className="text-[#172033]">8%</strong> (at least{' '}
            <strong className="text-[#172033]">3% employer</strong> and typically{' '}
            <strong className="text-[#172033]">5% employee</strong>) on qualifying earnings between
            £6,240 and £50,270 (£120–£967/week), unless your scheme calculates percentages on total
            gross salary.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#006B4E]">
            Cutting Employer Costs via Salary Sacrifice
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            When an employee exchanges salary for pension contributions via contractual salary
            sacrifice, NI-able pay falls before Class 1 NI is calculated—saving the business{' '}
            <strong className="text-[#172033]">15% Employer NI</strong> and the employee 8% (or 2%)
            Employee NI on the sacrificed contribution, provided remaining cash pay remains at or
            above the April 2026 £12.71/hour National Living Wage.
          </p>
        </div>
      </section>

      {/* Section: Benefits in Kind, Overheads & Apprenticeship Levy */}
      <section className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Class 1A NI on Benefits in Kind &amp; Role Overheads
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Taxable Benefits in Kind—such as company cars, private medical insurance, or gym
            memberships—attract <strong className="text-[#172033]">15% Class 1A Employer NI</strong>{' '}
            on their P11D taxable value (paid annually each July and ineligible for Employment
            Allowance offset). Non-taxable business overheads such as laptops, software licences,
            equipment, and job-specific training add directly to hiring budgets without incurring
            National Insurance.
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Apprenticeship Levy (0.5% Over £3,000,000 Payroll)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Larger UK employers with an annual NI-able pay bill exceeding{' '}
            <strong className="text-[#172033]">£3,000,000</strong> pay a{' '}
            <strong className="text-[#172033]">0.5% Apprenticeship Levy</strong> offset by a £15,000
            annual levy allowance—meaning 0.5% applies strictly to payroll above £3m. Our multi-staff
            calculator automatically checks whether your combined team payroll crosses the £3m
            threshold.
          </p>
        </div>
      </section>

      {/* Section: Engine-Computed Worked Examples */}
      <section aria-labelledby="ec-examples-heading" className="mt-12">
        <h2 id="ec-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Employer Cost Worked Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Every cost figure below is calculated directly by our 2026/27 UK Employer Cost engine:
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 1 · £30,000 Full-Time (Min Pension, No EA)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_30K_STANDARD.totalAnnualCostToEmployerPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              £30,000 salary + {formatPenceAsGbp(WORKED_30K_STANDARD.totalAnnualNetEmployerClass1NiPence)}{' '}
              Employer NI (15%) + {formatPenceAsGbp(WORKED_30K_STANDARD.totalAnnualEmployerPensionPence)}{' '}
              pension (3% qualifying) = {formatPenceAsGbp(WORKED_30K_STANDARD.monthlyTotalCostPence)}
              /mo (+{formatPercent(WORKED_30K_STANDARD.onCostPercentageOverGross)}).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 2 · 5 Staff @ £30,000 (+ £10.5k EA)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_5X30K_TEAM_EA.totalAnnualCostToEmployerPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              £150,000 salaries + {formatPenceAsGbp(WORKED_5X30K_TEAM_EA.totalAnnualNetEmployerClass1NiPence)}{' '}
              net NI (after £10,500 EA) + {formatPenceAsGbp(WORKED_5X30K_TEAM_EA.totalAnnualEmployerPensionPence)}{' '}
              pension ({formatPenceAsGbp(WORKED_5X30K_TEAM_EA.costPerEmployeeAnnualPence)}/person).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 3 · £45,000 + Salary Sacrifice + £1.2k Overheads
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_45K_SACRIFICE.totalAnnualCostToEmployerPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              5% employee sacrifice (£2,250) saves{' '}
              {formatPenceAsGbp(WORKED_45K_SACRIFICE.totalAnnualEmployerNiSavedBySacrificePence)}{' '}
              Employer NI. Includes £2,250 ER pension + £1,200 equipment/overheads.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 4 · £60k + £5k Bonus + £3k Benefits (15% 1A)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_60K_BENEFITS.totalAnnualCostToEmployerPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Includes {formatPenceAsGbp(WORKED_60K_BENEFITS.totalAnnualNetEmployerClass1NiPence)}{' '}
              Class 1 NI + {formatPenceAsGbp(WORKED_60K_BENEFITS.totalAnnualClass1ANiOnBenefitsPence)}{' '}
              Class 1A NI on £3k benefits + £3,250 ER pension + £1,500 overheads.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 5 · Apprentice Under 25 @ £24,000 (Cat H)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_APPRENTICE_24K.totalAnnualCostToEmployerPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              £0 Employer NI (below £50,270 UST) +{' '}
              {formatPenceAsGbp(WORKED_APPRENTICE_24K.totalAnnualEmployerPensionPence)} employer
              pension (3% qualifying) = +{formatPercent(WORKED_APPRENTICE_24K.onCostPercentageOverGross)}{' '}
              on-cost.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 6 · £3.5m Payroll (+ EA &amp; Levy)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_LEVY_3_5M.totalAnnualCostToEmployerPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              £3.5m gross + {formatPenceAsGbp(WORKED_LEVY_3_5M.totalAnnualNetEmployerClass1NiPence)}{' '}
              net NI + {formatPenceAsGbp(WORKED_LEVY_3_5M.totalAnnualEmployerPensionPence)} pension
              + {formatPenceAsGbp(WORKED_LEVY_3_5M.apprenticeshipLevyAnnualPence)} Levy.
            </p>
          </div>
        </div>
      </section>

      {/* Section: FAQs (Strictly ONLY the 2 supplied question keywords) */}
      <div className="mt-12">
        <FaqSection
          title="Employer Cost Calculator Frequently Asked Questions"
          subtitle="Direct 2026/27 answers on calculating total UK employment costs for staff and employers."
          faqs={EC_FAQS}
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
          heading="Related UK Payroll & Employment Calculators"
          subtitle="Pair this employer cost estimate with employee take-home pay and dedicated NI calculators:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="ec-sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="ec-sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government Sources (2026/27)
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            {OFFICIAL_EC_SOURCES.map((src) => (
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
          <strong className="text-[#172033]">
            Estimate Only — Not Legal, Tax, or Employment Advice:
          </strong>{' '}
          Outputs from this employer cost calculator are illustrative UK payroll budgeting estimates
          based on verified 2026/27 HMRC thresholds (15% Employer Class 1 and Class 1A NI, £5,000
          Secondary Threshold, £10,500 Employment Allowance, 3%/5% auto-enrolment on £6,240–£50,270
          qualifying earnings, and 0.5% Apprenticeship Levy over £3,000,000). Actual employment
          costs may vary with connected-company allowance sharing, contractual benefits, insurance,
          statutory leave payments, and HMRC RTI assessments. Consult a qualified accountant or
          employment adviser before finalising payroll commitments.
        </p>
      </aside>
    </main>
  );
}
