import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ConversionTable } from '@/components/ConversionTable';
import { FaqSection } from '@/components/FaqSection';
import { JsonLd } from '@/components/JsonLd';
import { MinimumWageTable } from '@/components/MinimumWageTable';
import { PartTimeSalaryCalculator } from '@/components/PartTimeSalaryCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { EditorialReviewCard } from '@/components/shared/EditorialReviewCard';
import { EditorialTrustBadge } from '@/components/shared/EditorialTrustBadge';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildTakeHomeMetadata,
  buildWebApplicationJsonLd,
  type FaqEntry,
} from '@/lib/seo';
import {
  calcWageNetBreakdown,
  fteFromPartTime,
  partTimeFromHourly,
  proRataHoliday,
  proRataSalary,
} from '@/lib/wage/calc';
import {
  DEFAULT_FT_DAYS,
  DEFAULT_FT_HOURS,
  MINIMUM_WAGE,
  PART_TIME_DAYS,
  STATUTORY_HOLIDAY_CAP_DAYS,
  STATUTORY_HOLIDAY_WEEKS,
} from '@/lib/wage/config';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatDays,
  formatFteFraction,
  formatFtePercent,
  formatHourlyRate,
  formatHours,
} from '@/lib/wage/format';

const PAGE_PATH = '/part-time-salary-calculator/' as const;
const PAGE_TITLE = 'Part Time Salary Calculator UK 2026/27 | Pro Rata Salary';
const PAGE_DESCRIPTION =
  'Calculate part time salary UK after tax, NI & student loans with our free 2026/27 part time salary calculator. Pro rata pay, FTE & holiday entitlement.';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  const hasQueryParams = Object.keys(params).length > 0;

  return buildTakeHomeMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    canonicalPath: PAGE_PATH,
    indexable: !hasQueryParams,
  });
}

const PART_TIME_FAQS: readonly FaqEntry[] = [
  {
    question: 'How to calculate part time salary?',
    answer:
      'Multiply your hourly rate by your weekly contracted hours and paid weeks per year (typically 52, or 39 for term-time roles), or multiply the full-time salary by your hours fraction (your hours divided by full-time hours such as 37.5 or 39). For example, 22.5 hours against a 37.5-hour £30,000 full-time salary gives 0.6 FTE (£18,000 gross/year), which after 2026/27 Income Tax and National Insurance leaves your net take-home pay.',
  },
  {
    question: 'What is the minimum wage for my age if I work part-time in 2026/27?',
    answer:
      'From 1 April 2026, UK statutory minimum hourly pay is £12.71/hr for age 21+, £10.85/hr for age 18 to 20, £8.00/hr for under 18s, and £8.00/hr for eligible apprentices. Part-time employees qualify for the exact same hourly floor for their age bracket regardless of how few hours a week they work.',
  },
  {
    question: 'How do I calculate my FTE (Full-Time Equivalent)?',
    answer:
      'Divide your contracted weekly hours by the organisation’s standard full-time hours (for instance, 35, 37.5, 39, or 40 hours per week). Working 25 hours on a 39-hour full-time contract gives an FTE ratio of 0.641 (64.1% FTE), or use our Part-time to FTE tab to scale part-time pay back to a 1.0 FTE salary.',
  },
  {
    question: 'Can I calculate part-time salary with a student loan?',
    answer:
      'Yes. Select Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 Scotland (£33,795), or Plan 5 (£25,000) to deduct 9% on 2026/27 earnings above your threshold, plus 6% above £21,000 if you also have a Postgraduate Loan. If your part-time annual pay stays below your plan limit, regular repayments are £0.',
  },
  {
    question: 'How does my tax code affect a part-time salary calculation?',
    answer:
      'Your PAYE tax code (standard 1257L in 2026/27, or S1257L in Scotland) tells your employer how much tax-free Personal Allowance (£12,570/year) to allocate across each payslip. If your part-time job is a second job, HMRC often allocates code BR (20% basic rate) to it because your main job already uses your £12,570 allowance.',
  },
  {
    question: 'Do part-time workers pay Income Tax and National Insurance?',
    answer:
      'Yes, using the exact same UK allowances as full-time staff. In 2026/27, you pay 0% Income Tax and 0% Class 1 Employee National Insurance up to £12,570 per year (£242/week), with 20% Income Tax (or Scottish 19%/20%/21% rates) and 8% NI applying only to earnings above those thresholds.',
  },
  {
    question: 'Can I calculate part-time salary for term-time only work?',
    answer:
      'Yes. Expand Term-time & part-year weeks worked in the Full-time to part-time tab and select 39 weeks (or enter your contracted paid weeks), then choose between 12 equal monthly instalments or being paid only during worked weeks. Your gross annual total stays identical under both schedules.',
  },
  {
    question: 'Does a workplace pension contribution affect my part-time take-home pay?',
    answer:
      'Yes. Under UK auto-enrolment rules (8% total minimum: 5% employee including relief plus 3% employer for eligible staff earning over £10,000/year), employee contributions lower your net pay but gain tax relief at your marginal rate — and salary sacrifice saves both Income Tax and Employee National Insurance.',
  },
  {
    question: 'How much statutory holiday and bank holiday leave do part-time workers get?',
    answer:
      'UK part-time staff receive 5.6 weeks of statutory paid annual leave scaled pro rata to the days or hours they work (for example, 3 days/week = 16.8 days, capped at 28 days for full-time). Under Part-time Workers Regulations, you must receive a pro-rata share of paid bank holidays rather than being penalised by shift days.',
  },
  {
    question: 'Can I include a bonus or commission in my part-time salary calculation?',
    answer:
      'Yes. Open Tax code, pension, student loan & bonus to enter an annual bonus or commission amount in pounds. The bonus is added to your pro-rata annual gross pay for 2026/27 Income Tax, National Insurance and student loan estimates without distorting your base hourly minimum wage check.',
  },
];

function DefaultServerFallback({
  worked30k,
  worked30kNet,
}: {
  worked30k: ReturnType<typeof proRataSalary>;
  worked30kNet: ReturnType<typeof calcWageNetBreakdown>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5">
        <p className="text-sm font-semibold text-[#172033]">
          Default illustration: £30,000 FTE ({formatHours(worked30k.partTimeHours)} /{' '}
          {formatHours(worked30k.fullTimeHours)} hrs)
        </p>
        <p className="mt-2 text-sm text-[#475569]">
          Enter a full-time salary or hourly rate, choose hours or days, pick your UK tax region and tax code, and add pension or student loan deductions once interactive controls load.
        </p>
      </div>
      <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-7">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 Pro Rata Gross &amp; Net Estimate ({formatFteFraction(worked30k.fteFraction)} FTE ·{' '}
          {formatFtePercent(worked30k.fteFraction)})
        </p>
        <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums sm:text-3xl">
          {formatCurrency(worked30k.annualSalary)}{' '}
          <span className="text-base font-medium text-[#475569]">gross per year</span>
        </p>
        <p className="mt-1 text-sm font-semibold text-[#006B4E] tabular-nums">
          Net take-home: {formatCurrency(worked30kNet.netAnnual)}/yr ·{' '}
          {formatCurrency(worked30kNet.netMonthly)}/mo · {formatHourlyRate(worked30kNet.netHourly)}/hr net
        </p>
        <p className="mt-2 text-xs text-[#475569] tabular-nums">
          Monthly gross: {formatCurrency(worked30k.monthlyPay)} · Weekly gross:{' '}
          {formatCurrency(worked30k.weeklyPay)} · Hourly gross: {formatHourlyRate(worked30k.hourlyRate)}/hr ·
          Holiday: {formatDays(worked30k.holidayEntitlement.days)} days
        </p>
      </div>
    </div>
  );
}

export default function PartTimeSalaryCalculatorPage() {
  const worked30k = proRataSalary({
    fullTimeSalary: 30000,
    basis: 'hours',
    fullTimeHours: DEFAULT_FT_HOURS,
    partTimeHours: 22.5,
  });

  const worked30kNet = calcWageNetBreakdown({
    grossAnnual: worked30k.annualSalary,
    annualPaidHours: worked30k.annualPaidHours,
    daysPerWeek: worked30k.partTimeDays,
    weeksPerYear: worked30k.weeksWorked,
    employmentStatus: 'employed',
    region: 'rUK',
    taxCode: '1257L',
  });

  const worked30kNetScotland = calcWageNetBreakdown({
    grossAnnual: worked30k.annualSalary,
    annualPaidHours: worked30k.annualPaidHours,
    daysPerWeek: worked30k.partTimeDays,
    weeksPerYear: worked30k.weeksWorked,
    employmentStatus: 'employed',
    region: 'scotland',
    taxCode: 'S1257L',
  });

  const worked30kThreeDays = proRataSalary({
    fullTimeSalary: 30000,
    basis: 'days',
    fullTimeDays: DEFAULT_FT_DAYS,
    partTimeDays: 3,
  });

  const workedFromHourly = partTimeFromHourly({
    hourlyRate: 15,
    hoursPerWeek: 20,
    weeksPerYear: 52,
    fullTimeHours: DEFAULT_FT_HOURS,
  });

  const workedReverseFte = fteFromPartTime({
    partTimeSalary: 18000,
    basis: 'hours',
    fullTimeHours: DEFAULT_FT_HOURS,
    partTimeHours: 22.5,
  });

  const termTimeExample = proRataSalary({
    fullTimeSalary: 30000,
    basis: 'hours',
    fullTimeHours: DEFAULT_FT_HOURS,
    partTimeHours: 22.5,
    weeksWorked: 39,
    partYearSchedule: 'spread',
  });

  const holiday3Days = proRataHoliday({ daysPerWeek: 3, hoursPerWeek: 22.5 });
  const holiday4Days = proRataHoliday({ daysPerWeek: 4, hoursPerWeek: 30 });
  const holiday6Days = proRataHoliday({ daysPerWeek: 6, hoursPerWeek: 45 });

  const canonicalUrl = buildAbsoluteUrl(PAGE_PATH);

  const webAppSchema = buildWebApplicationJsonLd({
    name: 'Part Time Salary Calculator UK (2026/27)',
    url: canonicalUrl,
    description: PAGE_DESCRIPTION,
  });
  const faqSchema = buildFaqPageJsonLd(PART_TIME_FAQS);
  const breadcrumbSchema = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Salary & Pay Calculators', path: '/salary-pay-calculators/' },
    { name: 'Part Time Salary Calculator UK', path: PAGE_PATH },
  ]);

  const relatedLinks = [
    {
      href: '/take-home-pay-calculator/',
      title: 'Take Home Pay Calculator UK',
      summary:
        'Work out your net pay after 2026/27 Income Tax, National Insurance, pensions and student loans.',
    },
    {
      href: '/hourly-wage-calculator/',
      title: 'Hourly Wage Calculator UK',
      summary:
        'Turn an hourly rate into daily, weekly and annual pay with overtime and +12.07% holiday accrual.',
    },
    {
      href: '/salary-to-hourly-rate-calculator/',
      title: 'Salary to Hourly Rate Calculator',
      summary:
        'Convert an annual full-time or part-time salary back into an exact gross and net hourly rate.',
    },
    {
      href: '/student-loan-repayment-calculator/',
      title: 'Student Loan Repayment Calculator',
      summary:
        'Model 2026/27 repayments across Plans 1, 2, 4, 5 and Postgraduate Loans on your pro-rata pay.',
    },
    {
      href: '/salary-sacrifice-calculator/',
      title: 'Salary Sacrifice Calculator UK',
      summary:
        'Compare pension salary sacrifice Income Tax and National Insurance savings on reduced hours.',
    },
    {
      href: '/annual-leave-calculator/',
      title: 'Annual Leave Calculator UK',
      summary:
        'Detailed 5.6-week statutory holiday calculator for part-year, leavers and irregular shifts.',
    },
  ] as const;

  const roundedDefaultForTax = Math.round(worked30k.annualSalary);

  return (
    <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
      <JsonLd data={webAppSchema} />
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />

      {/* 1. Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-[#475569] sm:mb-4">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-[#005EB8] hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/salary-pay-calculators/" className="hover:text-[#005EB8] hover:underline">
              Salary &amp; Pay Calculators
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-[#172033]" aria-current="page">
            Part Time Salary Calculator UK
          </li>
        </ol>
      </nav>

      {/* 2. Single H1 + 3. Intro & Freshness Meta */}
      <header className="mb-4 sm:mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Part Time Salary Calculator UK (2026/27)
        </h1>
        <CollapsibleIntro className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
          <p>
            Use our free part time salary calculator to convert any full-time annual salary or hourly rate into pro-rata annual, monthly, weekly, daily and hourly pay based on your contracted hours or days. Built for the <strong className="text-[#172033]">2026/27 UK tax year</strong>, this salary calculator part time tool works out gross and net take-home pay across England, Wales, NI and Scotland after Income Tax, Class 1 National Insurance, student loans and workplace pensions, while checking April 2026 minimum wage compliance and 5.6-week statutory holiday entitlement.
          </p>
        </CollapsibleIntro>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#475569] sm:mt-3">
          <span>Last updated: 6 April 2026</span>
          <span aria-hidden="true">·</span>
          <span>2026/27 UK Tax &amp; NI Rules</span>
          <span aria-hidden="true">·</span>
          <span>Minimum Wage from 1 April 2026</span>
        </div>
        <EditorialTrustBadge sourceLabel="Checked against HMRC & GOV.UK 2026/27" />
      </header>

      {/* 4. Interactive Calculator above the fold in reserved min-height container */}
      <section aria-label="Part time salary calculator" className="min-h-[420px] sm:min-h-[560px]">
        <noscript>
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-[#92400E]">
            JavaScript is disabled in your browser. Below is a server-rendered illustration for a £30,000 full-time salary at 22.5 hours per week (37.5h full-time), plus complete UK pro rata salary and tax breakdowns further down the page.
          </div>
        </noscript>
        <Suspense fallback={<DefaultServerFallback worked30k={worked30k} worked30kNet={worked30kNet} />}>
          <PartTimeSalaryCalculator />
        </Suspense>
      </section>

      <div className="mt-10 space-y-10">
        {/* 5. How to calculate part time salary */}
        <section
          aria-labelledby="how-to-calc-pt-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="how-to-calc-pt-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            How to calculate part time salary
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            To calculate part time salary UK employers apply a pro rata ratio comparing your contracted schedule against the full-time equivalent (FTE) role. Enter your full-time salary (or hourly wage), weekly hours or days, full-time standard (35, 37.5, 39 or 40 hours), UK region, tax code and deductions above to see gross and net figures without rounding intermediate fractions early.
          </p>

          <h3 className="mt-5 text-lg font-bold text-[#172033]">
            Pro-rata hours and days formulas
          </h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                Hours formula
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#172033]">
                Full-time salary × (Part-time hours ÷ Full-time hours)
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                Days formula
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#172033]">
                Full-time salary × (Days worked ÷ Full-time days)
              </p>
            </div>
          </div>

          <h3 className="mt-6 text-lg font-bold text-[#172033]">
            Worked example: £30,000 FTE on 22.5 hours per week (2026/27)
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Suppose a UK job advertises{' '}
            <strong className="text-[#172033]">£30,000 FTE</strong> for a{' '}
            <strong className="text-[#172033]">37.5-hour</strong> week (5 days of 7.5 hours) and you work{' '}
            <strong className="text-[#172033]">22.5 hours</strong> across 3 days on tax code 1257L:
          </p>

          <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 1 · FTE fraction</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                22.5 ÷ 37.5 = <strong>{formatFteFraction(worked30k.fteFraction)} FTE</strong> (
                {formatFtePercent(worked30k.fteFraction)})
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#ECFDF5]/60 p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 2 · Annual pro rata</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                £30,000 × 0.6 = <strong>{formatCurrency(worked30k.annualSalary)}/yr</strong> gross
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 3 · 2026/27 tax &amp; NI</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                Tax: <strong>{formatCurrency(worked30kNet.incomeTax)}</strong> · NI:{' '}
                <strong>{formatCurrency(worked30kNet.nationalInsurance)}</strong>
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#ECFDF5]/60 p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 4 · Net take-home</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                <strong>{formatCurrency(worked30kNet.netAnnual)}/yr</strong> (
                {formatCurrency(worked30kNet.netMonthly)}/mo)
              </p>
            </li>
          </ol>
        </section>

        {/* 6. Part time salary by days per week */}
        <section
          aria-labelledby="pt-by-days-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="pt-by-days-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Part time salary by days per week
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            How a <strong className="text-[#172033]">£30,000 full-time salary</strong> (based on a standard 5-day, 37.5-hour UK week) scales across 1, 2, 3 and 4 days per week, including your 5.6-week statutory holiday entitlement. Select any schedule for a dedicated breakdown:
          </p>

          <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Working pattern</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">FTE %</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Annual gross</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Monthly gross</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Weekly gross</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Holiday (5.6 wks)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {PART_TIME_DAYS.map((days) => {
                  const res = proRataSalary({
                    fullTimeSalary: 30000,
                    basis: 'days',
                    fullTimeDays: DEFAULT_FT_DAYS,
                    partTimeDays: days,
                  });
                  const isThree = days === 3;
                  return (
                    <tr key={days} className={isThree ? 'bg-[#ECFDF5]/50' : 'hover:bg-[#F8FAFC]'}>
                      <td className="px-4 py-2.5 font-semibold">
                        <Link
                          href={`/part-time-salary-calculator/?basis=days&fte=30000&ptDays=${days}`}
                          className="text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
                        >
                          {days} {days === 1 ? 'day' : 'days'} a week ({formatHours(res.partTimeHours)}{' '}
                          hrs)
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatFtePercent(res.fteFraction)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                        {formatCurrency(res.annualSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatCurrency(res.monthlyPay)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatCurrency(res.weeklyPay)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatDays(res.holidayEntitlement.days)} days (
                        {formatHours(res.holidayEntitlement.hours)} hrs)
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#F8FAFC] font-medium text-[#475569]">
                  <td className="px-4 py-2.5">5 days a week (Full-time, 37.5 hrs)</td>
                  <td className="px-4 py-2.5 text-right">100%</td>
                  <td className="px-4 py-2.5 text-right text-[#172033]">{formatCurrency(30000)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(30000 / 12)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(30000 / 52)}</td>
                  <td className="px-4 py-2.5 text-right">28 days (210 hrs)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#475569]">
            Working 3 days out of 5 on £30,000 FTE produces {formatCurrency(worked30kThreeDays.annualSalary)}/yr — identical to working 22.5 hours out of 37.5 hours whenever daily shift lengths match.
          </p>
        </section>

        {/* 7. Part time salary conversion table: £20k to £60k */}
        <ConversionTable mode="part-time" />

        {/* 8. Part time work salary calculator from an hourly rate */}
        <section
          aria-labelledby="pt-from-hourly-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="pt-from-hourly-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Part time work salary calculator from an hourly rate
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            If your part-time job quotes an hourly wage instead of an annual FTE figure, switch to the{' '}
            <strong className="text-[#172033]">Hourly to part-time</strong> tab above. Multiplying your hourly rate by contracted weekly hours and paid weeks turns hourly pay into an annual gross and net budget for 2026/27.
          </p>
          <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-relaxed text-[#475569] tabular-nums">
            <strong className="text-[#172033]">Example:</strong> Earning{' '}
            <strong className="text-[#172033]">
              {formatHourlyRate(workedFromHourly.hourlyRate)}/hour
            </strong>{' '}
            for <strong className="text-[#172033]">{formatHours(workedFromHourly.hoursPerWeek)} hours</strong>{' '}
            per week across 52 paid weeks equals{' '}
            <strong className="text-[#006B4E]">{formatCurrency(workedFromHourly.weeklyPay)}/week</strong>,{' '}
            <strong className="text-[#006B4E]">{formatCurrency(workedFromHourly.monthlyPay)}/month</strong>, and{' '}
            <strong className="text-[#006B4E]">{formatCurrency(workedFromHourly.annualSalary)}/year</strong>{' '}
            ({formatFtePercent(workedFromHourly.fteFraction)} of a 37.5-hour role), plus{' '}
            <strong className="text-[#172033]">
              {formatHours(workedFromHourly.holidayEntitlement.hours)} hours
            </strong>{' '}
            of statutory paid annual leave.
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#475569]">
            Need overtime multipliers, unpaid break deductions, or 12.07% rolled-up holiday pay? Use our{' '}
            <Link href="/hourly-wage-calculator/" className="font-semibold text-[#005EB8] hover:underline">
              hourly wage calculator
            </Link>
            , or try our{' '}
            <Link
              href="/salary-to-hourly-rate-calculator/"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              salary to hourly rate calculator
            </Link>{' '}
            to convert an annual contract into an hourly wage.
          </p>
        </section>

        {/* 9. Full-time equivalent (FTE) salary explained */}
        <section
          aria-labelledby="fte-explained-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="fte-explained-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Full-time equivalent (FTE) salary explained
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            UK job adverts routinely state the <strong className="text-[#172033]">full-time equivalent (FTE)</strong> salary rather than the cash you will receive on reduced hours, allowing applicants to benchmark pay scales consistently (1.0 FTE = full-time hours, commonly 35, 37.5, 39 or 40 hours per week).
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            To convert a part-time offer back into its full-time equivalent, divide your actual part-time pay by your FTE fraction (for example, earning{' '}
            <strong className="text-[#172033] tabular-nums">
              {formatCurrencyWhole(workedReverseFte.partTimeAnnualSalary)}
            </strong>{' '}
            over {formatHours(workedReverseFte.partTimeHours)} hours out of{' '}
            {formatHours(workedReverseFte.fullTimeHours)} hours ={' '}
            <strong className="text-[#006B4E] tabular-nums">
              {formatCurrencyWhole(workedReverseFte.fteAnnualSalary)} FTE
            </strong>
            ). Switch to the <strong className="text-[#172033]">Part-time to FTE</strong> tab in our part time salary calculator above whenever comparing job offers or pay bands.
          </p>
        </section>

        {/* 10. 2026/27 Tax, NI, Student Loan & Auto-Enrolment Pension Rules */}
        <section
          aria-labelledby="pt-tax-ni-loans-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="pt-tax-ni-loans-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            2026/27 UK Income Tax, National Insurance &amp; student loans for part-time staff
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Part-time employees are not taxed at a separate rate — HMRC applies the full 2026/27 tax-free allowances and thresholds to your actual part-time earnings rather than the full-time equivalent figure. Dropping from full-time to part-time therefore reduces your effective tax rate and lets you keep a larger share of every pound earned.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Income Tax bands &amp; £12,570 Personal Allowance
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                Your standard Personal Allowance is <strong className="text-[#172033]">£12,570</strong> (tapering by £1 for every £2 earned above £100,000, reaching £0 at £125,140). In England, Wales and Northern Ireland, taxable income is charged at 20% (£12,571–£50,270), 40% (£50,271–£125,140), and 45% (over £125,140). In Scotland, rates run from 19% Starter up to 48% Top (on £18,000/yr pro rata, net take-home is {formatCurrency(worked30kNet.netAnnual)} in rUK vs {formatCurrency(worked30kNetScotland.netAnnual)} in Scotland).
              </p>
              <p className="mt-2 text-[11px] text-[#475569]">
                Source:{' '}
                <a
                  href="https://www.gov.uk/income-tax-rates"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  GOV.UK Income Tax rates
                </a>
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Employee Class 1 National Insurance (8% / 2%)
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                For 2026/27, Class 1 Employee National Insurance (Category A) has a Primary Threshold of{' '}
                <strong className="text-[#172033]">£12,570/year</strong> (£242/week, £1,048/month) and an Upper Earnings Limit of <strong className="text-[#172033]">£50,270/year</strong> (£967/week, £4,189/month). You pay 8% on earnings between £12,570 and £50,270, and 2% above £50,270 — or £0 if pro-rata weekly earnings stay at or below £242/week.
              </p>
              <p className="mt-2 text-[11px] text-[#475569]">
                Source:{' '}
                <a
                  href="https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  HMRC NI rates and allowances
                </a>
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Student Loan repayments (Plans 1, 2, 4, 5 &amp; Postgraduate)
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                In 2026/27, undergraduate plans deduct <strong className="text-[#172033]">9%</strong> above your plan limit: Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 Scotland (£33,795), and Plan 5 (£25,000). Postgraduate Loans deduct <strong className="text-[#172033]">6%</strong> above £21,000 alongside any undergraduate plan. See our{' '}
                <Link
                  href="/student-loan-repayment-calculator/"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  student loan repayment calculator
                </Link>{' '}
                for monthly and weekly pay-period thresholds.
              </p>
              <p className="mt-2 text-[11px] text-[#475569]">
                Source:{' '}
                <a
                  href="https://www.gov.uk/repaying-your-student-loan/what-you-pay"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  GOV.UK Student Loan thresholds
                </a>
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Workplace pension &amp; auto-enrolment (8% minimum)
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                Part-time staff aged 22 to State Pension age earning over <strong className="text-[#172033]">£10,000/year</strong> (£192/week) are automatically enrolled into a workplace pension, with an <strong className="text-[#172033]">8% statutory minimum</strong> contribution (typically 5% employee including basic-rate tax relief and 3% employer). Compare net pay and NI savings with our{' '}
                <Link
                  href="/salary-sacrifice-calculator/"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  salary sacrifice calculator
                </Link>
                .
              </p>
              <p className="mt-2 text-[11px] text-[#475569]">
                Source:{' '}
                <a
                  href="https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  GOV.UK Workplace pensions
                </a>
              </p>
            </div>
          </div>

          <div className="mt-5">
            {/* Query params ?pay=&period=annual match /components/Calculator.tsx */}
            <Link
              href={`/take-home-pay-calculator/?pay=${roundedDefaultForTax}&period=annual`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
            >
              Estimate full payslip take home pay on {formatCurrencyWhole(roundedDefaultForTax)}/year →
            </Link>
          </div>
        </section>

        {/* 11. Part-time holiday entitlement and term-time pay */}
        <section
          aria-labelledby="pt-holiday-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="pt-holiday-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Part-time holiday entitlement &amp; term-time contracts
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Almost all UK workers are legally entitled to <strong className="text-[#172033]">5.6 weeks</strong> of paid annual leave per leave year under{' '}
            <a
              href="https://www.gov.uk/holiday-entitlement-rights"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              GOV.UK holiday entitlement rights
            </a>
            , capped at <strong className="text-[#172033]">{STATUTORY_HOLIDAY_CAP_DAYS} statutory days</strong> for full-time schedules. Under the Part-time Workers Regulations, your leave, pension eligibility, overtime thresholds and training rights are pro rata and never reduced unfairly compared with full-time staff.
          </p>

          <h3 className="mt-5 text-lg font-bold text-[#172033]">
            5.6-week statutory annual leave examples
          </h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">3 days / week (22.5 hrs)</p>
              <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
                {formatDays(holiday3Days.days)} days ({formatHours(holiday3Days.hours)} hours)
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                3 days × {STATUTORY_HOLIDAY_WEEKS} weeks. If bank holidays are included in leave, Monday closures you normally work count toward this pot.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">4 days / week (30 hrs)</p>
              <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
                {formatDays(holiday4Days.days)} days ({formatHours(holiday4Days.hours)} hours)
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                4 days × {STATUTORY_HOLIDAY_WEEKS} weeks. Employers often express leave in hours when shift lengths vary by day.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">6 days / week (capped)</p>
              <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
                {formatDays(holiday6Days.days)} days max cap
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Statutory holiday in days is legally capped at {STATUTORY_HOLIDAY_CAP_DAYS} days even for 6-day rotas unless contracted higher.
              </p>
            </div>
          </div>

          <h3 id="term-time-heading" className="mt-6 text-lg font-bold text-[#172033]">
            Term-time and part-year contracts (38 or 39 weeks)
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#475569] tabular-nums">
            School support staff, teaching assistants and seasonal workers often work <strong className="text-[#172033]">38 or 39 weeks a year</strong> rather than 52. Working 22.5 hours a week on a £30,000 FTE salary for 39 weeks produces{' '}
            <strong className="text-[#006B4E]">{formatCurrency(termTimeExample.annualSalary)}/year</strong>{' '}
            ({formatCurrency(termTimeExample.monthlyPay)}/month spread across 12 months, or{' '}
            {formatCurrency(termTimeExample.weeklyPayDuringWorkedWeeks)}/week during worked weeks — compared with {formatCurrency(worked30k.annualSalary)}/year over 52 weeks). Need leave pro-rated for a mid-year start date? Use our{' '}
            <Link href="/annual-leave-calculator/" className="font-semibold text-[#005EB8] hover:underline">
              annual leave calculator
            </Link>
            .
          </p>
        </section>

        {/* 12. Is your part time hourly rate above the National Minimum Wage? */}
        <div className="space-y-4">
          <section
            aria-labelledby="pt-nmw-intro-heading"
            className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
          >
            <h2
              id="pt-nmw-intro-heading"
              className="text-2xl font-bold tracking-tight text-[#172033]"
            >
              Is your part time hourly rate above the National Minimum Wage?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Every salaried part-time job has an effective base hourly rate that must meet or exceed the UK statutory floor for every hour actually worked. Our tool divides your base pro rata salary by your real contracted working hours and checks it automatically against the 1 April 2026{' '}
              <a
                href="https://www.gov.uk/national-minimum-wage-rates"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                GOV.UK National Minimum Wage rates
              </a>{' '}
              (£{MINIMUM_WAGE.current.nlw21Plus.toFixed(2)}/hr for age 21+, £{MINIMUM_WAGE.current.age18to20.toFixed(2)}/hr for 18–20, £{MINIMUM_WAGE.current.under18.toFixed(2)}/hr for under 18s and eligible apprentices):
            </p>
          </section>
          <MinimumWageTable />
        </div>

        {/* 13. FAQ Section (uses exact PART_TIME_FAQS array as FAQPage JSON-LD) */}
        <FaqSection
          faqs={PART_TIME_FAQS}
          title="Frequently asked questions"
          subtitle="Clear 2026/27 UK answers on how to calculate part time salary, FTE conversion, Income Tax, NI, student loans, pensions and holiday entitlement."
        />

        {/* 14. Related Calculators */}
        <RelatedCalculatorsSection
          items={relatedLinks}
          heading="Related calculators"
          headingId="pt-related-heading"
          subtitle="Explore more UK salary, tax, pension and employment calculators built for the 2026/27 tax year:"
          columns={3}
        />

        <EditorialReviewCard
          subjectLabel="2026/27 UK pro-rata salary, Income Tax, Class 1 NI, and 5.6-week statutory holiday rules"
        />

        {/* 15. Footer Disclaimer */}
        <footer className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 text-xs text-[#475569]">
          Estimate only based on 2026/27 UK Income Tax, National Insurance, student loan, workplace pension and April 2026 National Minimum Wage rules. This calculator does not provide tax, payroll, financial or legal advice.
        </footer>
      </div>
    </main>
  );
}
