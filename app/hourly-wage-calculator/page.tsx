import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ConversionTable } from '@/components/ConversionTable';
import { FaqSection } from '@/components/FaqSection';
import { JsonLd } from '@/components/JsonLd';
import { MinimumWageTable } from '@/components/MinimumWageTable';
import { WageCalculator } from '@/components/WageCalculator';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildTakeHomeMetadata,
  buildWebApplicationJsonLd,
  type FaqEntry,
} from '@/lib/seo';
import { calcWageNetBreakdown, hourlyToEarnings, salaryToHourly } from '@/lib/wage/calc';
import { DEFAULT_HOURS, MINIMUM_WAGE } from '@/lib/wage/config';
import { formatCurrency, formatHourlyRate } from '@/lib/wage/format';

const PAGE_PATH = '/hourly-wage-calculator/' as const;
const PAGE_TITLE =
  'Hourly Wage Calculator UK 2026/27 | Gross & Net Hourly Pay';
const PAGE_DESCRIPTION =
  'Free UK hourly wage calculator for 2026/27. Convert hourly pay or salary into daily, weekly, monthly and annual gross & net take-home pay after tax and NI.';

export const metadata: Metadata = buildTakeHomeMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  canonicalPath: PAGE_PATH,
  indexable: true,
});

const HOURLY_WAGE_FAQS: readonly FaqEntry[] = [
  {
    question: 'How do you calculate hourly wage from annual salary?',
    answer:
      'Divide your annual gross salary by your paid hours per year. Multiply weekly contracted hours by 52 (or 52.14 for 365 days divided by 7), then divide your annual salary by that total. On a £30,000 salary and 37.5 hours a week over 52 weeks (1,950 hours), your hourly wage is £15.38.',
  },
  {
    question: 'How to calculate annual salary to hourly wage?',
    answer:
      'Take your annual salary, divide it by 52 to find your weekly gross pay, and divide that weekly amount by your normal contracted hours per week. If you want your effective rate per physically worked hour rather than paid weeks including annual leave, divide by 46.4 weeks (52 minus 5.6 statutory weeks) instead.',
  },
  {
    question: 'How to calculate hourly wage from yearly salary?',
    answer:
      'First confirm whether your contract uses 35, 37.5 or 40 hours per week after deducting any unpaid lunch breaks. Multiply those weekly paid hours by 52 weeks to get annual paid hours, then divide your yearly salary by that figure. A £35,000 salary over 40 hours a week (2,080 hours) equals £16.83 per hour.',
  },
  {
    question: 'How to calculate your hourly wage from salary?',
    answer:
      'Use the Salary to hourly tab above by entering your yearly, monthly or weekly gross pay, your weekly working hours and your chosen weeks basis (52, 52.14 or excluding 5.6 weeks holiday). The tool immediately converts your salary into gross and estimated 2026/27 net take-home hourly, daily, weekly and monthly pay after Income Tax, NI, pensions and student loans, and checks UK National Minimum Wage compliance.',
  },
  {
    question: 'What is the UK National Living Wage from April 2026?',
    answer:
      'From 1 April 2026, the UK National Living Wage for workers aged 21 and over is £12.71 per hour. Workers aged 18 to 20 are entitled to at least £10.85 per hour, while the under-18 rate and first-year apprentice rate are both £8.00 per hour. Working 37.5 hours a week at £12.71 equals £24,784.50 a year.',
  },
  {
    question: 'Should I divide an annual salary by 52 or 52.14 weeks?',
    answer:
      'Most UK payroll departments and employment contracts divide annual salary by 52 weeks when estimating weekly or hourly equivalents. Dividing by 52.14 (365 divided by 7, or 366 ÷ 7 in a leap year) reflects the exact calendar year and lowers the derived hourly rate by around 0.27%.',
  },
  {
    question: 'How does 12.07% rolled-up holiday pay work for hourly workers?',
    answer:
      'Full-time UK staff receive 5.6 weeks of statutory paid leave across 46.4 working weeks, and 5.6 divided by 46.4 equals 12.07%. For irregular-hours or part-year workers whose employers pay rolled-up holiday pay alongside wages, an extra 12.07% is added to each hour worked — turning £12.71/hr into £14.24/hr inclusive.',
  },
];

function DefaultServerFallback({
  worked15,
  worked15Net,
}: {
  worked15: ReturnType<typeof hourlyToEarnings>;
  worked15Net: ReturnType<typeof calcWageNetBreakdown>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] lg:col-span-5">
        <p className="text-sm font-semibold text-[#172033]">
          Default illustration: {formatHourlyRate(worked15.baseHourlyRate)}/hour ({DEFAULT_HOURS} hrs/wk)
        </p>
        <p className="mt-2 text-sm text-[#475569]">
          Enter your hourly wage or switch to salary-to-hourly mode, set weekly hours, employment status, tax code, pension and student loan once interactive controls load.
        </p>
      </div>
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] lg:col-span-7">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 Default Gross &amp; Net Estimate (52 weeks · 1257L)
        </p>
        <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums sm:text-3xl">
          {formatCurrency(worked15.totalAnnual)}{' '}
          <span className="text-base font-medium text-[#475569]">gross per year</span>
        </p>
        <p className="mt-1 text-xs font-semibold text-[#006B4E] tabular-nums">
          Net take-home: {formatCurrency(worked15Net.netAnnual)}/yr ·{' '}
          {formatCurrency(worked15Net.netMonthly)}/mo ·{' '}
          {formatHourlyRate(worked15Net.netHourly)}/hr
        </p>
        <p className="mt-2 text-sm text-[#475569] tabular-nums">
          Gross Monthly: {formatCurrency(worked15.totalMonthly)} · Weekly:{' '}
          {formatCurrency(worked15.totalWeekly)} · Daily:{' '}
          {formatCurrency(worked15.totalDaily)}
        </p>
      </div>
    </div>
  );
}

export default function HourlyWageCalculatorPage() {
  const worked15 = hourlyToEarnings({
    hourlyRate: 15,
    hoursPerWeek: 37.5,
    daysPerWeek: 5,
    weeksPerYear: 52,
  });
  const worked15Net = calcWageNetBreakdown({
    grossAnnual: worked15.totalAnnual,
    annualPaidHours: worked15.paidHoursPerWeek * worked15.effectiveWeeksPerYear,
    daysPerWeek: worked15.daysPerWeek,
    weeksPerYear: worked15.effectiveWeeksPerYear,
  });

  const worked30k = salaryToHourly({
    salary: 30000,
    hoursPerWeek: 37.5,
    daysPerWeek: 5,
    weeksBasis: '52',
  });
  const worked30kCalendar = salaryToHourly({
    salary: 30000,
    hoursPerWeek: 37.5,
    weeksBasis: '52.14',
  });
  const worked30kWorkedOnly = salaryToHourly({
    salary: 30000,
    hoursPerWeek: 37.5,
    weeksBasis: 'exclude-holiday',
  });

  const worked15WithOtAndHoliday = hourlyToEarnings({
    hourlyRate: MINIMUM_WAGE.current.nlw21Plus,
    hoursPerWeek: 37.5,
    overtimeHoursPerWeek: 5,
    overtimeMultiplier: 1.5,
    holidayPayMode: 'accrual-12-07',
  });

  const canonicalUrl = buildAbsoluteUrl(PAGE_PATH);

  const webAppSchema = buildWebApplicationJsonLd({
    name: 'Hourly Wage Calculator UK (2026/27)',
    url: canonicalUrl,
    description: PAGE_DESCRIPTION,
  });
  const faqSchema = buildFaqPageJsonLd(HOURLY_WAGE_FAQS);
  const breadcrumbSchema = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Salary & Pay Calculators', path: '/salary-pay-calculators/' },
    { name: 'Hourly Wage Calculator UK', path: PAGE_PATH },
  ]);

  const relatedLinks = [
    {
      href: '/take-home-pay-calculator/',
      title: 'Take Home Pay Calculator',
      summary:
        'Convert your gross annual wage into net monthly pay after 2026/27 Income Tax, NI and pensions.',
    },
    {
      href: '/salary-to-hourly-rate-calculator/',
      title: 'Salary to Hourly Rate Calculator',
      summary:
        'Dedicated annual-to-hourly comparison across custom weekly shift patterns and unpaid breaks.',
    },
    {
      href: '/overtime-pay-calculator/',
      title: 'Overtime Pay Calculator',
      summary:
        'Calculate time-and-a-quarter, time-and-a-half, double-time and shift enhancement pay.',
    },
    {
      href: '/part-time-salary-calculator/',
      title: 'Part-Time Salary Calculator',
      summary:
        'Work out pro-rata annual pay and holiday entitlement when working reduced weekly hours.',
    },
    {
      href: '/annual-leave-calculator/',
      title: 'Annual Leave Calculator',
      summary:
        'Calculate 5.6 weeks statutory UK holiday allowance in days or hours for variable shifts.',
    },
    {
      href: '/self-employed-tax-calculator/',
      title: 'Self-Employed Tax Calculator',
      summary:
        'Estimate Income Tax and Class 4 National Insurance on freelance hourly billings.',
    },
  ] as const;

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
            Hourly Wage Calculator UK
          </li>
        </ol>
      </nav>

      {/* 2. Single H1 + 3. Intro & Freshness Meta */}
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Hourly Wage Calculator UK
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#475569]">
          Use our free hourly wage calculator UK to turn any wage per hour and shift pattern into daily, weekly, four-weekly, monthly and annual gross and estimated net take-home pay — or flip modes to convert a salary back into an hourly rate. Built as a complete hours and wage calculator for the 2026/27 tax year, this wage calculator hourly tool supports employed PAYE and self-employed deductions, deducts unpaid breaks, adds optional overtime or 12.07% holiday pay, and checks UK National Minimum Wage compliance.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#475569]">
          <span>Last updated: 6 April 2026</span>
          <span aria-hidden="true">·</span>
          <span>Minimum wage rates from 1 April 2026</span>
        </div>
      </header>

      {/* 4. Interactive Calculator above the fold in reserved min-height container */}
      <section aria-label="Hourly wage calculator" className="min-h-[580px]">
        <noscript>
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-[#92400E]">
            JavaScript is disabled in your browser. Below is a static illustration for £15.00/hour at 37.5 hours a week, plus full UK conversion and minimum wage tables below.
          </div>
        </noscript>
        <Suspense fallback={<DefaultServerFallback worked15={worked15} worked15Net={worked15Net} />}>
          <WageCalculator />
        </Suspense>
      </section>

      <div className="mt-10 space-y-10">
        {/* 5. Annual salary to hourly wage formula */}
        <section
          aria-labelledby="salary-to-hourly-method-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="salary-to-hourly-method-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Annual salary to hourly wage formula
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            To convert a UK salary into a wage per hour, divide annual gross pay by the total paid hours worked across the year (or use our dedicated{' '}
            <Link
              href="/salary-to-hourly-rate-calculator/"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              salary to hourly rate calculator
            </Link>
            ). On a <strong className="text-[#172033]">£30,000</strong> full-time salary working{' '}
            <strong className="text-[#172033]">37.5 paid hours per week</strong> (7.5 hours a day excluding unpaid lunch breaks), the three standard UK bases produce:
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/60 p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Standard 52-week basis</p>
              <p className="mt-1 text-xl font-bold text-[#006B4E] tabular-nums">
                {formatHourlyRate(worked30k.hourlyRate)}/hr
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] tabular-nums">
                £30,000 ÷ (52 × 37.5 = 1,950 paid hours). Matches most UK salaried employment contracts including paid holiday.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#172033]">Exact calendar year (52.14 wks)</p>
              <p className="mt-1 text-xl font-bold text-[#172033] tabular-nums">
                {formatHourlyRate(worked30kCalendar.hourlyRate)}/hr
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] tabular-nums">
                £30,000 ÷ ((365 ÷ 7) × 37.5 = 1,955.36 hours). Useful for exact daily accrual and leap-year payroll audits.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#172033]">Worked hours only (46.4 wks)</p>
              <p className="mt-1 text-xl font-bold text-[#172033] tabular-nums">
                {formatHourlyRate(worked30kWorkedOnly.hourlyRate)}/hr
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] tabular-nums">
                £30,000 ÷ (46.4 × 37.5 = 1,740 hours) after excluding 5.6 weeks of statutory paid leave — handy when comparing with freelance day rates.
              </p>
            </div>
          </div>
        </section>

        {/* 6. How to calculate pay from an hourly wage */}
        <section
          aria-labelledby="hourly-to-pay-method-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="hourly-to-pay-method-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            How to calculate pay from an hourly wage
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Keep full precision during intermediate steps rather than rounding weekly pay prematurely. For{' '}
            <strong className="text-[#172033]">{formatHourlyRate(worked15.baseHourlyRate)}/hour</strong> at{' '}
            <strong className="text-[#172033]">37.5 paid hours per week</strong> across 52 weeks (5 days a week, 7.5 hours a day):
          </p>

          <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 1 · Weekly pay</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                £15.00 × 37.5 hrs = <strong>{formatCurrency(worked15.totalWeekly)}</strong>
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 2 · Daily &amp; 4-weekly</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                Daily: <strong>{formatCurrency(worked15.totalDaily)}</strong> · 4-weekly:{' '}
                <strong>{formatCurrency(worked15.totalFourWeekly)}</strong>
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 3 · Annual gross</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                {formatCurrency(worked15.totalWeekly)} × 52 ={' '}
                <strong>{formatCurrency(worked15.totalAnnual)}</strong>
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#ECFDF5]/60 p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 4 · Calendar monthly</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                {formatCurrency(worked15.totalAnnual)} ÷ 12 ={' '}
                <strong>{formatCurrency(worked15.totalMonthly)}</strong>
              </p>
            </li>
          </ol>
        </section>

        {/* 7. Hourly wage conversion table */}
        <ConversionTable mode="hourly" />

        {/* 8. Salary to hourly wage table */}
        <ConversionTable mode="salary" />

        {/* 9. UK National Minimum Wage and National Living Wage rates */}
        <MinimumWageTable />

        {/* 10. Overtime, unpaid breaks and holiday pay */}
        <section
          aria-labelledby="overtime-breaks-holiday-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="overtime-breaks-holiday-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Overtime, unpaid breaks and holiday pay
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-sm font-bold text-[#172033]">Unpaid meal &amp; rest breaks</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                Under UK employment rules, statutory 20-minute rest breaks do not have to be paid unless your contract states otherwise. If you work an 8-hour shift with a 30-minute unpaid lunch each day across 5 days, your paid weekly time is 37.5 hours rather than 40 — and our calculator deducts that automatically so minimum wage checks stay accurate.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-sm font-bold text-[#172033]">Overtime multipliers (1.25×, 1.5×, 2×)</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                UK employers do not legally have to pay extra for overtime as long as average pay across your pay reference period meets the statutory minimum wage. Where contracts pay 1.5× for weekends or 2× for bank holidays, 5 hours at £12.71/hr (1.5×) adds{' '}
                <strong className="text-[#172033] tabular-nums">
                  {formatCurrency(worked15WithOtAndHoliday.overtimeWeekly)}
                </strong>{' '}
                per week to gross pay — model multi-tier shift enhancements in our{' '}
                <Link
                  href="/overtime-pay-calculator/"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  overtime pay calculator
                </Link>
                .
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-sm font-bold text-[#172033]">Rolled-up 12.07% holiday pay</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                For irregular-hours and part-year contracts where employers pay statutory 5.6-week annual leave as an ongoing 12.07% uplift, switching holiday mode adds +12.07% per paid hour — raising £12.71/hr to{' '}
                <strong className="text-[#172033] tabular-nums">
                  {formatHourlyRate(worked15WithOtAndHoliday.effectiveHourlyRate)}/hr
                </strong>{' '}
                before Income Tax and National Insurance. Check your leave allowance in days or hours using our{' '}
                <Link
                  href="/annual-leave-calculator/"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  annual leave calculator
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        {/* 11. Gross pay vs take home pay */}
        <section
          aria-labelledby="gross-vs-net-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="gross-vs-net-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Gross pay vs take home pay
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Contracted hourly rates are quoted in <strong className="text-[#172033]">gross pay</strong> before tax deductions. If you work reduced weekly hours on a salaried FTE contract, try our{' '}
            <Link
              href="/part-time-salary-calculator/"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              part-time salary calculator
            </Link>{' '}
            for pro rata annual pay and holiday entitlement, or our{' '}
            <Link
              href="/self-employed-tax-calculator/"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              self-employed tax calculator
            </Link>{' '}
            when comparing freelance billings against PAYE wages. Once annual earnings exceed the £12,570 Personal Allowance and Class 1/Class 4 National Insurance threshold in 2026/27, your take-home hourly rate reflects Income Tax (20% basic rate in England, Wales and Northern Ireland, or 19%–48% across Scottish bands), 8% Class 1 Employee NI (or 6% Class 4 NI if self-employed) up to £50,270, pension contributions and student loan repayments (Plan 1 £26,900, Plan 2 £29,385, Plan 4 £33,795, Plan 5 £25,000, Postgrad £21,000).
          </p>
          <div className="mt-4">
            <Link
              href={`/take-home-pay-calculator/?salary=${Math.round(worked15.totalAnnual)}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
            >
              Calculate take home pay on {formatCurrency(worked15.totalAnnual)}/year →
            </Link>
          </div>
        </section>

        {/* 12. FAQ Section */}
        <FaqSection
          faqs={HOURLY_WAGE_FAQS}
          title="Frequently asked questions"
          subtitle="Clear UK answers on hourly-to-annual conversion, salary-to-hourly formulas, National Minimum Wage and holiday pay."
        />

        {/* 13. Related Calculators */}
        <RelatedCalculatorsSection
          items={relatedLinks}
          heading="Related calculators"
          headingId="hourly-related-heading"
          subtitle="Explore more UK salary, tax and employment tools built for the 2026/27 tax year:"
          columns={3}
        />

        {/* 14. Footer Disclaimer */}
        <footer className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 text-xs text-[#475569]">
          This calculator gives an estimate only based on 2026/27 UK tax, National Insurance and April 2026 minimum wage rules and is not tax or financial advice.
        </footer>
      </div>
    </main>
  );
}
