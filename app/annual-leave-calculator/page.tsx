import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { AnnualLeaveCalculator } from '@/components/calculators/AnnualLeaveCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateAnnualLeave,
  type AnnualLeaveResult,
} from '@/lib/calculations/annualLeave';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';

const spec = KEYWORD_MAP['annual-leave'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-computed 2026/27 worked examples for SSR content, tables, and fallback rendering
const WORKED_FULL_TIME = calculateAnnualLeave({
  basis: 'days',
  daysPerWeek: 5,
  ukNation: 'england-wales',
  bankHolidayTreatment: 'included',
});

const WORKED_PART_TIME_3D = calculateAnnualLeave({
  basis: 'days',
  daysPerWeek: 3,
  ukNation: 'england-wales',
  bankHolidayTreatment: 'included',
});

const WORKED_HOURS_20 = calculateAnnualLeave({
  basis: 'hours',
  daysPerWeek: 3,
  hoursPerWeek: 20,
  fullTimeHoursPerWeek: 37.5,
  ukNation: 'england-wales',
  bankHolidayTreatment: 'included',
  payRateUnit: 'hourly',
  payRatePence: 1500,
});

const WORKED_LEAVER_6M = calculateAnnualLeave({
  basis: 'days',
  daysPerWeek: 5,
  employmentMode: 'leaver',
  leaveYearStartIso: '2026-04-01',
  leaveYearEndIso: '2027-03-31',
  workerStartOrLeaveIso: '2026-09-30',
  leaveAlreadyTaken: 6,
  payRateUnit: 'daily',
  payRatePence: 135_00,
});

const WORKED_IRREGULAR_1000 = calculateAnnualLeave({
  basis: 'irregular-hours',
  irregularHoursWorked: 1000,
  fullTimeHoursPerWeek: 37.5,
  payRateUnit: 'hourly',
  payRatePence: 1350,
});

const WORKED_NHS_5_TO_10 = calculateAnnualLeave({
  basis: 'days',
  entitlementScheme: 'nhs-5-to-10',
  daysPerWeek: 5,
  fullTimeHoursPerWeek: 37.5,
  ukNation: 'england-wales',
  bankHolidayTreatment: 'additional',
});

// Strictly uses ONLY the 7 supplied question keywords in the FAQ section
const ANNUAL_LEAVE_FAQS: FaqItem[] = [
  {
    question: 'How is annual leave calculated?',
    answer:
      'In the UK, statutory annual leave is calculated by multiplying the days or hours you work each week by 5.6 weeks under the Working Time Regulations 1998. Full-time staff working five or more days per week receive the statutory minimum of 28 days, whereas irregular-hours workers accrue leave at 12.07% of hours worked.',
  },
  {
    question: 'How to calculate annual leave?',
    answer:
      'Select your working pattern (days per week, contracted weekly hours, or irregular hours), enter your leave year dates if you are joining or leaving mid-year, and choose how bank holidays apply to your contract. Subtract any days or hours already taken and add approved carry-over to see your net balance.',
  },
  {
    question: 'How to calculate annual leave entitlement?',
    answer:
      'Multiply a full-time 5-day schedule by 5.6 weeks to get 28 statutory days (or 210 hours on a 37.5-hour week). If your contract grants enhanced allowance—such as NHS Agenda for Change tiers of 27, 29, or 33 days plus 8 bank holidays—enter that contractual total to measure your full entitlement.',
  },
  {
    question: 'How do you calculate annual leave?',
    answer:
      'Take your weekly working commitment and scale it by 5.6 weeks, then adjust for the calendar proportion of the leave year you are employed if you start or leave partway through. Because employers cannot legally round statutory leave down, retain exact decimals such as 16.8 days or round up.',
  },
  {
    question: 'How to calculate pro rata annual leave?',
    answer:
      'For part-time schedules, multiply your regular days or hours by 5.6 (for example, 3 days × 5.6 = 16.8 days, or 20 hours × 5.6 = 112 hours per year). When working only part of a leave year, multiply that annual total by the number of calendar days employed divided by 365.',
  },
  {
    question: 'How to calculate holiday entitlement?',
    answer:
      'Confirm whether the 8 England and Wales bank holidays (9 in Scotland, 10 in Northern Ireland) are included within your 28-day allowance or paid on top. Dividing your weekly hours by full-time hours gives your exact FTE percentage so pro-rata bank holidays and contractual days stay aligned.',
  },
  {
    question: 'How do you calculate holiday entitlement?',
    answer:
      'Add your pro-rata statutory or contractual leave to any carry-over agreed under Regulation 13A (up to 1.6 weeks), then deduct leave already used. If you are leaving employment with positive untaken leave, your employer must pay that remaining balance in your final payslip.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Employment Calculators', url: '/employment-calculators/' as const },
  { name: 'Annual Leave Calculator', url: '/annual-leave-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    title: 'Part-Time Salary Calculator',
    href: '/part-time-salary-calculator/' as const,
    summary: 'Calculate pro-rata gross and take-home salary based on part-time hours vs full-time.',
  },
  {
    title: 'Overtime Pay Calculator',
    href: '/overtime-pay-calculator/' as const,
    summary: 'Work out extra hours at 1.25x, 1.5x, or 2x overtime multipliers and tax impact.',
  },
  {
    title: 'Statutory Sick Pay Calculator',
    href: '/statutory-sick-pay-calculator/' as const,
    summary: 'Check 2026/27 Day-1 Statutory Sick Pay (£123.25/wk or 80% AWE) rules.',
  },
  {
    title: 'Take Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Estimate UK PAYE Income Tax, National Insurance, and net pay for 2026/27.',
  },
];

const OFFICIAL_ANNUAL_LEAVE_SOURCES = [
  {
    label: 'GOV.UK: Holiday entitlement rights (5.6 weeks & 28-day statutory rules)',
    url: 'https://www.gov.uk/holiday-entitlement-rights',
  },
  {
    label: 'GOV.UK: Calculate your holiday entitlement (days, hours & 12.07%)',
    url: 'https://www.gov.uk/calculate-your-holiday-entitlement',
  },
  {
    label: 'GOV.UK: UK bank holidays (England & Wales, Scotland, Northern Ireland)',
    url: 'https://www.gov.uk/bank-holidays',
  },
  {
    label: 'NHS Employers: Agenda for Change Handbook Section 13 (Annual Leave)',
    url: 'https://www.nhsemployers.org/publications/tchandbook',
  },
  {
    label: 'ACAS: Checking holiday entitlement, carry-over & leaving a job',
    url: 'https://www.acas.org.uk/checking-holiday-entitlement',
  },
];

const UK_ANNUAL_LEAVE_RULES_TABLE = [
  {
    rule: 'Statutory Minimum (Full-Time)',
    figure: '5.6 weeks (28 days)',
    detail: 'Capped at 28 days for employees working 5, 6, or 7 days per week under WTR 1998',
  },
  {
    rule: 'Part-Time Pro-Rata (Days / Hours)',
    figure: 'Days or Hours × 5.6',
    detail: 'Example: 3 days/wk = 16.8 days; 20 hrs/wk = 112 hours (cannot be rounded down)',
  },
  {
    rule: 'Irregular-Hours & Part-Year Accrual',
    figure: '12.07% of hours worked',
    detail: 'Statutory 5.6 ÷ (52 − 5.6) rate applied per pay period, capped at 5.6 FT weeks/year',
  },
  {
    rule: 'Bank Holidays — England & Wales',
    figure: '8 days / year',
    detail: 'Employers decide whether bank holidays are included inside 28 days or added on top',
  },
  {
    rule: 'Bank Holidays — Scotland / Northern Ireland',
    figure: '9 days (Scot) / 10 days (NI)',
    detail: 'Pro-rated by FTE share for part-time staff so part-timers are treated fairly',
  },
  {
    rule: 'NHS Agenda for Change (<5 yrs / 5–10 yrs / 10+ yrs)',
    figure: '27 / 29 / 33 days + 8 BH',
    detail: 'Equals 35 / 37 / 41 total paid days (262.5 / 277.5 / 307.5 hrs on a 37.5-hour week)',
  },
  {
    rule: 'Regulation 13A Carry-Over Benchmark',
    figure: 'Up to 1.6 weeks (8 days)',
    detail: 'Additional statutory leave may carry into the next leave year by written agreement',
  },
];

function DefaultAnnualLeaveFallback({ result }: { result: AnnualLeaveResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 UK statutory annual leave illustration (5 days/week, full leave year)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Total entitlement</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {result.totalEntitlementWithBankHolidays} days
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Equivalent hours (37.5h wk)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {result.equivalentHours} hours
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Bank holidays (E&amp;W)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {result.proRataBankHolidays} days
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Max Reg 13A carry-over</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {result.maxStatutoryCarryOverUnits} days
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function AnnualLeaveCalculatorPage() {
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
          buildFaqSchema(ANNUAL_LEAVE_FAQS),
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

      {/* Header, H1 & >300 Words Pre-Calculator UK Annual Leave Guidance */}
      <header className="mb-4 sm:mb-6">
        <div>
          <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
            Last reviewed: 6 April 2026 · UK Leave Year 2026/27 (Working Time Regulations 1998)
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
            {spec.h1}
          </h1>
          <CollapsibleIntro className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
            <p>
              Use our free{' '}
              <strong className="font-semibold text-[#172033]">annual leave calculator</strong> to
              check your UK statutory and contractual paid time off for 2026/27. Built as a complete{' '}
              <strong className="font-semibold text-[#172033]">holiday entitlement calculator</strong>{' '}
              for employees, HR teams, and payroll managers, it helps you{' '}
              <strong className="font-medium text-[#172033]">calculate annual leave</strong> in days
              or hours across full-time, part-time, irregular-hours, and NHS Agenda for Change
              schedules without rounding statutory days down. Full-time staff working five or more days
              per week receive at least 28 paid days, while part-timers receive a fair pro-rata
              share based on contracted shifts or weekly hours.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  How to use this annual leave calculator UK tool
                </p>
                <p className="mt-1.5">
                  Start by selecting whether you want to{' '}
                  <strong className="font-medium text-[#172033]">
                    calculate holiday entitlement based on hours worked
                  </strong>
                  , regular days per week, or 12.07% irregular-hours accrual. In this{' '}
                  <strong className="font-medium text-[#172033]">annual leave calculator UK</strong>{' '}
                  workspace, pick statutory 5.6 weeks, an NHS service tier, or your custom employer
                  allowance, then choose your UK nation so England &amp; Wales (8), Scotland (9), or
                  Northern Ireland (10) bank holidays are pro-rated accurately alongside optional gross
                  holiday pay estimates from your hourly, daily, or annual salary rate.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  Part-year joiners, leavers &amp; carry-over balance checks
                </p>
                <p className="mt-1.5">
                  This <strong className="font-medium text-[#172033]">holiday entitlement calculator uk</strong>{' '}
                  doubles as a{' '}
                  <strong className="font-medium text-[#172033]">
                    holiday entitlement when leaving a job calculator
                  </strong>{' '}
                  by comparing your exact leave-year start and end dates (such as April to March or
                  January to December) against leave already taken and Regulation 13A carry-over.
                  Whether you are{' '}
                  <strong className="font-medium text-[#172033]">calculating annual leave</strong> for
                  a new starter or checking unused final pay, you can also review our{' '}
                  <Link
                    href="/blog/uk-holiday-entitlement-and-ssp-rules-2026-27/"
                    className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
                  >
                    2026/27 UK Holiday Entitlement &amp; SSP Guide
                  </Link>
                  .
                </p>
              </div>
            </div>
          </CollapsibleIntro>
        </div>
      </header>

      {/* Interactive Annual Leave Calculator Above the Fold */}
      <section aria-label="Annual leave calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default 2026/27 statutory illustration (5
              days/week, full leave year):
            </p>
            <p className="mt-1 text-[#475569]">
              Statutory entitlement: {WORKED_FULL_TIME.totalEntitlementWithBankHolidays} days (
              {WORKED_FULL_TIME.equivalentHours} hours on a 37.5-hour week) · Bank holidays (E&amp;W):{' '}
              {WORKED_FULL_TIME.proRataBankHolidays} days · Max Regulation 13A carry-over:{' '}
              {WORKED_FULL_TIME.maxStatutoryCarryOverUnits} days.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultAnnualLeaveFallback result={WORKED_FULL_TIME} />}>
          <AnnualLeaveCalculator />
        </Suspense>
      </section>

      {/* Overview Cards */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="al-scope-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="al-scope-heading" className="text-xl font-bold text-[#172033]">
            How This Annual Leave Entitlement Calculator Works
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Built as an all-in-one{' '}
              <strong className="text-[#172033]">annual leave entitlement calculator</strong>, our
              engine computes statutory 5.6-week leave, contractual FTE pro-rating, 12.07%
              irregular-hours accrual, UK regional bank holidays, and optional final holiday pay in
              integer pence via Decimal.js.
            </p>
            <p>
              When you{' '}
              <strong className="text-[#172033]">calculate holiday entitlement</strong> in hours
              mode or days mode, the calculator keeps exact 2-decimal precision—showing both days
              and hours side by side alongside a rounded-up half-day reference so employers never
              underpay statutory leave.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="al-rules-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="al-rules-heading" className="text-xl font-bold text-[#172033]">
            Statutory Minimum (5.6 Weeks / 28 Days) &amp; Rounding Rules
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Under Regulations 13 and 13A of the Working Time Regulations 1998, most UK workers are
            entitled to <strong className="text-[#172033]">5.6 weeks</strong> of paid annual leave,
            capped at <strong className="text-[#172033]">28 days</strong> even if you work 6 or 7
            days per week. Employers are legally prohibited from rounding statutory leave down—for
            example, 16.8 days cannot be reduced to 16 days.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Leave year dates (1 April 2026 – 31 March 2027) &amp; carry-over (1.6 weeks)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            Common UK leave years run 1 April – 31 March or 1 January – 31 December. Of your 5.6
            statutory weeks, 4 weeks derive from Regulation 13 and{' '}
            <strong className="text-[#172033]">1.6 weeks</strong> (8 days for a 5-day full-time
            worker) derive from Regulation 13A, which may be carried into the following leave year
            where a written agreement permits (unless sick or family leave rules protect more).
          </p>
        </section>
      </div>

      {/* Section: 2026/27 Statutory Rules, Bank Holidays & NHS Tiers Table */}
      <section aria-labelledby="al-rules-table-heading" className="mt-12">
        <h2 id="al-rules-table-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK Annual Leave Rules, Bank Holidays &amp; NHS Tiers
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Verified statutory rules, regional UK public holidays, and NHS Agenda for Change Section
          13 entitlements supported inside this tool:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              2026/27 UK Statutory Leave, Bank Holiday &amp; NHS Agenda for Change Benchmarks
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Rule / Entitlement Category
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right">
                  2026/27 Benchmark
                </th>
                <th scope="col" className="px-4 py-2.5">
                  How It Applies
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {UK_ANNUAL_LEAVE_RULES_TABLE.map((row) => (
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

      {/* Section: Pro-Rata Hours, Irregular Hours & Leaving a Job */}
      <section aria-labelledby="al-methods-heading" className="mt-12">
        <h2 id="al-methods-heading" className="text-2xl font-bold text-[#172033]">
          Pro-Rata Hours, Irregular Hours (12.07%) &amp; Leaving a Job Rules
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Different working patterns require different calculation formulas under UK employment
          law. Use the formulas below to check every payslip or contract figure when you{' '}
          <strong className="text-[#172033]">calculate annual leave</strong> manually.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Pro-rata hours worked &amp; 12.07% irregular-hours accrual
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              When working fixed part-time hours (for example, 20 hours against a 37.5-hour
              full-time week), calculating entitlement in hours prevents uneven shift lengths from
              distorting your allowance. Irregular-hours and part-year workers use the statutory
              12.07% accrual percentage on hours worked per pay period.
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#172033]">
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Statutory Hours = Weekly Hours × 5.6 (FTE Cap: 28 × Daily Hrs)
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Contractual Pro-Rata = Full-Time Allowance × (Contracted Hrs ÷ FT Hrs)
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Irregular Accrual = Hours Worked × 12.07% (Capped at 5.6 × FT Hrs)
              </li>
            </ul>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Final holiday pay calculation when leaving employment
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              If your job ends mid-year, statutory leave accrues smoothly across calendar days
              employed (no employer may reduce unused statutory leave on termination). If you have
              already taken more days than you accrued, your employer can only recover the excess
              from final pay if a prior written agreement says so.
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#172033]">
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Period Share = Calendar Days Employed ÷ Total Leave-Year Days
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Net Leaver Balance = (Annual Leave × Period Share) + Carry-Over − Taken
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Final Holiday Pay = Net Leaver Balance × Daily / Hourly Pay Rate
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section: Engine-Computed Worked Examples */}
      <section aria-labelledby="al-examples-heading" className="mt-12">
        <h2 id="al-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Worked Annual Leave Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Real outputs generated directly by our 2026/27 UK annual leave calculation engine:
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Full-Time 5 Days (28 Days)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              5 days/wk, 37.5h full-time week, England &amp; Wales (8 BH included)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Statutory 5.6 weeks</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {WORKED_FULL_TIME.totalEntitlementWithBankHolidays} days
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Hours equivalent</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_FULL_TIME.equivalentHours} hours
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Remaining after 8 BH</dt>
                <dd className="font-mono text-[#172033]">
                  {WORKED_FULL_TIME.remainingIfBankHolidaysIncluded} bookable days
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Part-Time 3 Days/Week</h3>
            <p className="mt-1 text-xs text-[#475569]">
              3 days × 5.6 weeks (cannot be rounded down to 16 days)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Exact entitlement</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {WORKED_PART_TIME_3D.proRataEntitlement} days
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Pro-rata bank holidays</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_PART_TIME_3D.proRataBankHolidays} days
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Half-day rounded-up ref</dt>
                <dd className="font-mono text-[#172033]">
                  {WORKED_PART_TIME_3D.roundedUpHalfDayEntitlement} days
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">20 Hours / 37.5h Week</h3>
            <p className="mt-1 text-xs text-[#475569]">
              Hourly contract at £15.00/hr across full leave year
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Statutory leave (hours)</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {WORKED_HOURS_20.totalEntitlementWithBankHolidays} hours
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">FTE share</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_HOURS_20.proRataFtePercent}%
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Holiday pay value</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_HOURS_20.totalEntitlementPayPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Leaving Job 30 Sep 2026</h3>
            <p className="mt-1 text-xs text-[#475569]">
              1 Apr 2026 – 30 Sep 2026 (183/365 days), 6 days taken, £135/day
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Accrued to leaving date</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_LEAVER_6M.proRataEntitlement} days
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Net untaken balance</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {WORKED_LEAVER_6M.netRemainingLeave} days
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Final holiday payout</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_LEAVER_6M.remainingOrFinalPayPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Irregular Hours (12.07%)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              1,000 hours worked at £13.50/hr under statutory 12.07% accrual
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Accrued leave hours</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {WORKED_IRREGULAR_1000.proRataEntitlement} hours
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Equivalent 7.5h days</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_IRREGULAR_1000.equivalentDays} days
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Accrued holiday pay</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_IRREGULAR_1000.totalEntitlementPayPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">NHS 5–10 Years Service</h3>
            <p className="mt-1 text-xs text-[#475569]">
              Agenda for Change Section 13: 29 days + 8 bank holidays (37.5h wk)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Base AfC annual leave</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_NHS_5_TO_10.proRataEntitlement} days
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Plus bank holidays</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  +{WORKED_NHS_5_TO_10.proRataBankHolidays} days
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total NHS paid leave</dt>
                <dd className="font-mono text-[#006B4E]">
                  {WORKED_NHS_5_TO_10.totalEntitlementWithBankHolidays} days (
                  {WORKED_NHS_5_TO_10.equivalentHours}h)
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* FAQs (Strictly 7 supplied question keywords; single FAQPage schema in top JsonLd) */}
      <div className="mt-12">
        <FaqSection
          title="Frequently Asked Annual Leave Questions (2026/27)"
          faqs={ANNUAL_LEAVE_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Related Calculators */}
      <RelatedCalculatorsSection items={RELATED_TOOLS} columns={2} className="mt-12" />

      {/* Official GOV.UK, NHS Employers & ACAS Sources + Prominent Non-Advice Disclaimer */}
      <section
        aria-labelledby="al-sources-heading"
        className="mt-12 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 sm:p-6"
      >
        <h2 id="al-sources-heading" className="text-lg font-bold text-[#172033]">
          Official GOV.UK, NHS Employers &amp; ACAS Sources (2026/27)
        </h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {OFFICIAL_ANNUAL_LEAVE_SOURCES.map((source) => (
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
            Informational estimate only — not legal or employment advice:
          </strong>{' '}
          All figures shown on this page reflect statutory UK Working Time Regulations minimums,
          standard UK regional bank holidays, and published NHS Agenda for Change Section 13
          entitlements. Always verify your written employment contract, workplace holiday policy, and
          ACAS guidance before making payroll or employment decisions.
        </p>
      </section>
    </main>
  );
}
