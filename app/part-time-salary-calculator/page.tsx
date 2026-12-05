import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ConversionTable } from '@/components/ConversionTable';
import { FaqSection } from '@/components/FaqSection';
import { JsonLd } from '@/components/JsonLd';
import { MinimumWageTable } from '@/components/MinimumWageTable';
import { PartTimeSalaryCalculator } from '@/components/PartTimeSalaryCalculator';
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
  fteFromPartTime,
  partTimeFromHourly,
  proRataHoliday,
  proRataSalary,
} from '@/lib/wage/calc';
import {
  DEFAULT_FT_DAYS,
  DEFAULT_FT_HOURS,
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
  'Free part time salary calculator for the UK. Work out your pro rata salary from a full-time salary and your hours or days, plus holiday entitlement.';

export const metadata: Metadata = buildTakeHomeMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  canonicalPath: PAGE_PATH,
  indexable: true,
});

const PART_TIME_FAQS: readonly FaqEntry[] = [
  {
    question: 'How to calculate part time salary?',
    answer:
      'Divide your part-time weekly hours by your company’s normal full-time weekly hours, then multiply that fraction by the full-time annual salary. For example, working 22.5 hours against a 37.5-hour full-time contract gives 0.6 FTE (60%), so a £30,000 full-time salary becomes £18,000 pro rata per year before tax.',
  },
  {
    question: 'How do you calculate part time salary UK by days instead of hours?',
    answer:
      'Divide the number of days you work each week by the standard full-time working week (usually 5 days) and multiply by the full-time salary. Working 3 days out of 5 equals 60% FTE: on a £30,000 full-time salary, your pro rata annual gross pay is £18,000 (£1,500 per month), assuming equal shift lengths.',
  },
  {
    question: 'What does FTE mean on a part time job advert?',
    answer:
      'FTE stands for Full-Time Equivalent and shows what a part-time role would pay if worked on full-time hours (1.0 FTE). A salary advertised as "£30,000 FTE (pro rata)" means you receive the share matching your hours — such as 0.6 FTE (£18,000) for 22.5 hours out of 37.5, or 0.8 FTE (£24,000) for 4 days.',
  },
  {
    question: 'How much statutory holiday do part time workers get in the UK?',
    answer:
      'UK part-time employees receive the same 5.6 weeks of statutory paid annual leave as full-time staff, scaled pro rata to the days or hours they work. Someone working 3 days a week is entitled to 16.8 days (3 × 5.6) per year, while full-time 5-day workers are capped at 28 days.',
  },
  {
    question: 'Do part time workers get paid bank holidays?',
    answer:
      'Under UK Part-time Workers Regulations, you must not be treated less favourably than comparable full-time staff. If full-time workers get bank holidays paid on top of 20 days’ leave (or included inside 28 days), you receive a pro-rata share of the full bank holiday allowance regardless of which days you normally work.',
  },
  {
    question: 'How does term-time only pro rata salary work?',
    answer:
      'Term-time workers multiply their pro-rata weekly pay by contracted working weeks (typically 38 or 39 school weeks plus rolled-in holiday weeks) and divide by 52 to express an annual salary. Employers usually spread that annual figure into 12 equal monthly instalments so your pay stays steady during school holidays.',
  },
  {
    question: 'Do part time workers pay Income Tax and National Insurance?',
    answer:
      'Part-time workers use the exact same UK tax allowances as full-time staff. In 2026/27 you pay 0% Income Tax and Employee National Insurance on earnings up to £12,570 per year (£242/week), with 20% Income Tax and 8% NI applying only to earnings above those thresholds.',
  },
];

function DefaultServerFallback({
  worked30k,
}: {
  worked30k: ReturnType<typeof proRataSalary>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] lg:col-span-5">
        <p className="text-sm font-semibold text-[#172033]">
          Default illustration: £30,000 FTE ({formatHours(worked30k.partTimeHours)} /{' '}
          {formatHours(worked30k.fullTimeHours)} hrs)
        </p>
        <p className="mt-2 text-sm text-[#475569]">
          Enter a full-time salary, switch between hours or days, convert part-time pay back to FTE, or calculate from an hourly rate once interactive controls load.
        </p>
      </div>
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] lg:col-span-7">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 Pro Rata Gross Estimate ({formatFteFraction(worked30k.fteFraction)} FTE ·{' '}
          {formatFtePercent(worked30k.fteFraction)})
        </p>
        <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums sm:text-3xl">
          {formatCurrency(worked30k.annualSalary)}{' '}
          <span className="text-base font-medium text-[#475569]">per year</span>
        </p>
        <p className="mt-2 text-sm text-[#475569] tabular-nums">
          Monthly: {formatCurrency(worked30k.monthlyPay)} · Weekly:{' '}
          {formatCurrency(worked30k.weeklyPay)} · Hourly: {formatHourlyRate(worked30k.hourlyRate)}/hr ·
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
        'Convert an annual full-time or part-time salary back into an exact hourly rate.',
    },
    {
      href: '/annual-leave-calculator/',
      title: 'Annual Leave Calculator UK',
      summary:
        'Detailed 5.6-week statutory holiday calculator for part-year, leavers and irregular shifts.',
    },
    {
      href: '/overtime-pay-calculator/',
      title: 'Overtime Pay Calculator UK',
      summary:
        'Estimate additional pay at 1.25×, 1.5× or 2× when picking up extra shifts beyond contracted hours.',
    },
    {
      href: '/redundancy-calculator/',
      title: 'Redundancy Pay Calculator UK',
      summary:
        'Check statutory redundancy entitlement based on weekly part-time pay, age and length of service.',
    },
  ] as const;

  const roundedDefaultForTax = Math.round(worked30k.annualSalary);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={webAppSchema} />
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />

      {/* 1. Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[#475569]">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-[#005EB8] hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/salary-pay-calculators/" className="hover:text-[#005EB8] hover:underline">
              Salary &amp; Pay
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-[#172033]" aria-current="page">
            Part Time Salary Calculator UK
          </li>
        </ol>
      </nav>

      {/* 2. Single H1 + 3. Intro & Freshness Meta */}
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Part Time Salary Calculator UK
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#475569]">
          Use our free part time salary calculator to convert any full-time annual salary into a pro rata part-time salary based on the hours or days you actually work. Built for UK payroll norms in 2026/27, this salary calculator part time tool also reverses part-time pay into its full-time equivalent (FTE), estimates term-time earnings, checks minimum wage compliance, and works out your 5.6-week statutory holiday entitlement.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#475569]">
          <span>Last updated: 6 April 2026</span>
          <span aria-hidden="true">·</span>
          <span>Rates from 1 April 2026</span>
        </div>
      </header>

      {/* 4. Interactive Calculator above the fold in reserved min-height container */}
      <section aria-label="Part time salary calculator" className="min-h-[600px]">
        <noscript>
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-[#92400E]">
            JavaScript is disabled in your browser. Below is a server-rendered illustration for a £30,000 full-time salary at 22.5 hours per week (37.5h full-time), plus complete UK pro rata salary tables further down the page.
          </div>
        </noscript>
        <Suspense fallback={<DefaultServerFallback worked30k={worked30k} />}>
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
            To calculate part time salary UK employers use a simple pro rata ratio comparing your contracted schedule against the full-time equivalent (FTE) role. Keep exact fractions during intermediate steps rather than rounding percentages early:
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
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

          <p className="mt-4 text-sm leading-relaxed text-[#475569]">
            Worked example: suppose a UK job pays{' '}
            <strong className="text-[#172033]">£30,000 FTE</strong> for a{' '}
            <strong className="text-[#172033]">37.5-hour</strong> week (5 days of 7.5 hours) and you work{' '}
            <strong className="text-[#172033]">22.5 hours</strong> across 3 days:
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
                £30,000 × 0.6 = <strong>{formatCurrency(worked30k.annualSalary)}/yr</strong>
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 3 · Monthly &amp; weekly</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                Monthly: <strong>{formatCurrency(worked30k.monthlyPay)}</strong> · Weekly:{' '}
                <strong>{formatCurrency(worked30k.weeklyPay)}</strong>
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 4 · Holiday &amp; hourly</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                <strong>{formatHourlyRate(worked30k.hourlyRate)}/hr</strong> ·{' '}
                <strong>{formatDays(worked30k.holidayEntitlement.days)} days</strong> leave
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
                          href={`/part-time-salary-calculator/30000/${days}/`}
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
            Notice that working 3 days out of 5 on £30,000 FTE produces {formatCurrency(worked30kThreeDays.annualSalary)}/yr — identical to working 22.5 hours out of 37.5 hours whenever daily shift length stays the same.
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
            <strong className="text-[#172033]">Hourly to part-time</strong> tab above. Multiplying your hourly rate by contracted weekly hours and paid weeks turns hourly pay into a clear monthly and annual budget.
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
            , or use our{' '}
            <Link
              href="/salary-to-hourly-rate-calculator/"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              salary to hourly rate calculator
            </Link>{' '}
            if you already have an annual offer.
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
            UK job adverts routinely state the <strong className="text-[#172033]">full-time equivalent (FTE)</strong> salary rather than the cash you will receive on a part-time contract, so applicants can compare roles on a like-for-like basis (1.0 FTE = full-time hours).
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            To reverse a part-time offer back into its full-time equivalent, divide your actual part-time pay by your FTE fraction (for example, earning{' '}
            <strong className="text-[#172033] tabular-nums">
              {formatCurrencyWhole(workedReverseFte.partTimeAnnualSalary)}
            </strong>{' '}
            over {formatHours(workedReverseFte.partTimeHours)} hours out of{' '}
            {formatHours(workedReverseFte.fullTimeHours)} hours ={' '}
            <strong className="text-[#006B4E] tabular-nums">
              {formatCurrencyWhole(workedReverseFte.fteAnnualSalary)} FTE
            </strong>
            ). Use the <strong className="text-[#172033]">Part-time to FTE</strong> tab above to run that check whenever benchmarking pay scales or internal promotions.
          </p>
        </section>

        {/* 10. Part-time holiday entitlement */}
        <section
          aria-labelledby="pt-holiday-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="pt-holiday-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Part-time holiday entitlement
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Almost all UK workers are legally entitled to <strong className="text-[#172033]">5.6 weeks</strong> of paid annual leave per leave year under GOV.UK rules, capped at <strong className="text-[#172033]">{STATUTORY_HOLIDAY_CAP_DAYS} statutory days</strong> for full-time schedules. Under the Part-time Workers Regulations, your leave, pension eligibility, overtime thresholds and training rights are <strong className="text-[#172033]">pro rata — never reduced unfairly</strong> compared with full-time colleagues:
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">3 days / week (22.5 hrs)</p>
              <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
                {formatDays(holiday3Days.days)} days ({formatHours(holiday3Days.hours)} hours)
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                3 days × {STATUTORY_HOLIDAY_WEEKS} weeks. If bank holidays are included in leave, any Monday closures you normally work count toward this total.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">4 days / week (30 hrs)</p>
              <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
                {formatDays(holiday4Days.days)} days ({formatHours(holiday4Days.hours)} hours)
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                4 days × {STATUTORY_HOLIDAY_WEEKS} weeks. Employers often convert holiday to hours when shift lengths vary from day to day.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">6 days / week (capped)</p>
              <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
                {formatDays(holiday6Days.days)} days max cap
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Even if you work 6 days a week, statutory holiday in days is legally capped at {STATUTORY_HOLIDAY_CAP_DAYS} days unless your contract grants extra.
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-[#475569]">
            Calculating leave part-way through a leave year or for irregular hours? Try our dedicated{' '}
            <Link href="/annual-leave-calculator/" className="font-semibold text-[#005EB8] hover:underline">
              annual leave calculator
            </Link>
            .
          </p>
        </section>

        {/* 11. Term-time and part-year workers */}
        <section
          aria-labelledby="term-time-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="term-time-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Term-time and part-year workers
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Many school support staff, teaching assistants and seasonal workers work <strong className="text-[#172033]">38 or 39 weeks a year</strong> rather than 52. Your total annual salary scales by both your weekly hours fraction and your contracted paid weeks — and whether your employer pays you across 12 equal monthly instalments or only during weeks worked, the annual gross total is identical.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#475569] tabular-nums">
            For instance, working 22.5 hours a week on a £30,000 FTE salary for <strong className="text-[#172033]">39 weeks</strong> gives{' '}
            <strong className="text-[#006B4E]">{formatCurrency(termTimeExample.annualSalary)}/year</strong>{' '}
            ({formatCurrency(termTimeExample.monthlyPay)}/month spread over 12 months, or{' '}
            {formatCurrency(termTimeExample.weeklyPayDuringWorkedWeeks)}/week during worked weeks — compared with {formatCurrency(worked30k.annualSalary)}/year over 52 weeks). Expand{' '}
            <strong className="text-[#172033]">Term-time &amp; part-year weeks worked</strong> in the calculator above to model your exact weeks.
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
              Every salaried part-time job still has an effective hourly rate that must stay at or above the UK statutory floor for every hour actually worked. Whenever you reduce your days or work extra unpaid minutes, our calculator automatically divides your pro rata salary by your real working hours and checks it against the 1 April 2026 National Living Wage (£12.71/hr for age 21+) and age-band rates below:
            </p>
          </section>
          <MinimumWageTable />
        </div>

        {/* 13. Part time pay vs take home pay */}
        <section
          aria-labelledby="pt-vs-take-home-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="pt-vs-take-home-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Part time pay vs take home pay
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Because your tax-free <strong className="text-[#172033]">£12,570 Personal Allowance</strong> and Employee National Insurance threshold remain full-sized when you work part-time, dropping from full-time to part-time almost always reduces your effective tax rate — meaning you keep a larger share of every pound earned. If your pro rata gross pay sits at or below £12,570 a year (and you have no second job using your allowance), you pay £0 Income Tax and £0 Class 1 National Insurance.
          </p>
          <div className="mt-4">
            {/* Query params ?pay=&period=annual match /components/Calculator.tsx */}
            <Link
              href={`/take-home-pay-calculator/?pay=${roundedDefaultForTax}&period=annual`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
            >
              Estimate take home pay after tax on {formatCurrencyWhole(roundedDefaultForTax)}/year →
            </Link>
          </div>
        </section>

        {/* 14. FAQ Section (uses exact PART_TIME_FAQS array as FAQPage JSON-LD) */}
        <FaqSection
          faqs={PART_TIME_FAQS}
          title="Frequently asked questions"
          subtitle="Clear UK answers on calculating part time pro rata salary, FTE conversion, bank holidays and term-time pay."
        />

        {/* 15. Related Calculators */}
        <RelatedCalculatorsSection
          items={relatedLinks}
          heading="Related calculators"
          headingId="pt-related-heading"
          subtitle="Explore more UK salary, tax and employment calculators built for the 2026/27 tax year:"
          columns={3}
        />

        {/* 16. Footer Disclaimer */}
        <footer className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 text-xs text-[#475569]">
          This calculator gives an estimate before tax and National Insurance. It is not financial or legal advice.
        </footer>
      </div>
    </main>
  );
}
