import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Calculator } from '@/components/Calculator';
import { ExamplesTable } from '@/components/ExamplesTable';
import { FaqSection, TAKE_HOME_FAQS } from '@/components/FaqSection';
import { JsonLd } from '@/components/JsonLd';
import { RatesTables } from '@/components/RatesTables';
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
} from '@/lib/seo';
import { calcTakeHome } from '@/lib/tax/calc';
import { DEFAULT_TAX_YEAR, TAX_YEARS } from '@/lib/tax/config';
import { formatGBP, formatGBPWhole, formatPercent } from '@/lib/tax/format';

const PAGE_PATH = '/take-home-pay-calculator/' as const;
const PAGE_TITLE = 'Take Home Pay Calculator UK 2026/27 | Pay After Tax Tool';
const PAGE_DESCRIPTION =
  'Free take home pay calculator UK 2026/27. Calculate take home pay with our pay after tax calculator: Income Tax, NI, pensions and student loans—try it free.';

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

function DefaultServerFallback({
  workedResult,
}: {
  workedResult: ReturnType<typeof calcTakeHome>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5">
        <p className="text-sm font-semibold text-[#172033]">Default illustration: £30,000 salary</p>
        <p className="mt-2 text-sm text-[#475569]">
          Enter your gross pay, pay frequency, UK region, pension contribution and student loan plan once interactive controls load.
        </p>
      </div>
      <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-7">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 Default Estimate (Tax code 1257L)
        </p>
        <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums sm:text-3xl">
          Your take home pay: {formatGBP(workedResult.periods.takeHome.monthly)}{' '}
          <span className="text-base font-medium text-[#475569]">per month</span>
        </p>
        <p className="mt-2 text-sm text-[#475569] tabular-nums">
          Annual take-home: {formatGBP(workedResult.takeHomePay)} · Income Tax:{' '}
          {formatGBP(workedResult.incomeTax)} · National Insurance:{' '}
          {formatGBP(workedResult.nationalInsurance)}
        </p>
      </div>
    </div>
  );
}

export default function TakeHomePayCalculatorPage() {
  const cfg = TAX_YEARS[DEFAULT_TAX_YEAR];

  const worked30k = calcTakeHome({
    grossPay: 30000,
    payPeriod: 'annual',
    region: 'rUK',
    taxCode: '1257L',
    pension: { type: 'none', mode: 'percent', value: 0 },
    studentLoanPlan: 'none',
    postgradLoan: false,
  });

  const compare50kRuk = calcTakeHome({ grossPay: 50000, region: 'rUK' });
  const compare50kScot = calcTakeHome({ grossPay: 50000, region: 'scotland' });
  const compare30kScot = calcTakeHome({ grossPay: 30000, region: 'scotland' });

  const canonicalUrl = buildAbsoluteUrl(PAGE_PATH);

  const webAppSchema = buildWebApplicationJsonLd({
    name: 'Take Home Pay Calculator UK (2026/27)',
    url: canonicalUrl,
    description: PAGE_DESCRIPTION,
  });
  const faqSchema = buildFaqPageJsonLd(TAKE_HOME_FAQS);
  const breadcrumbSchema = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Salary & Pay Calculators', path: '/salary-pay-calculators/' },
    { name: 'Take Home Pay Calculator UK', path: PAGE_PATH },
  ]);

  const relatedLinks = [
    {
      href: '/national-insurance-calculator/',
      title: 'National Insurance Calculator',
      summary: 'Check Class 1 employee and Class 4 self-employed NI thresholds for 2026/27.',
    },
    {
      href: '/salary-sacrifice-calculator/',
      title: 'Salary Sacrifice Calculator',
      summary: 'Compare tax and NI savings on workplace pensions and EV schemes.',
    },
    {
      href: '/student-loan-repayment-calculator/',
      title: 'Student Loan Repayment Calculator',
      summary: 'Estimate Plan 1, Plan 2, Plan 4, Plan 5 and Postgraduate deductions.',
    },
    {
      href: '/salary-to-hourly-rate-calculator/',
      title: 'Salary to Hourly Rate Calculator',
      summary: 'Convert any annual UK salary into an hourly and daily pay rate.',
    },
    {
      href: '/pension-tax-relief-calculator/',
      title: 'Pension Tax Relief Calculator',
      summary: 'Compare Net Pay and Relief at Source HMRC tax relief at your tax band.',
    },
    {
      href: '/self-employed-tax-calculator/',
      title: 'Self-Employed Tax Calculator',
      summary: 'Calculate Income Tax and Class 4 NI on freelance or sole trader profits.',
    },
  ] as const;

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
            Take Home Pay Calculator UK
          </li>
        </ol>
      </nav>

      {/* 2. Single H1 + 3. Intro & Freshness Meta (>= 300 words) */}
      <header className="mb-4 sm:mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Take Home Pay Calculator UK (2026/27)
        </h1>
        <CollapsibleIntro className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
          <p>
            Use our free <strong className="font-semibold text-[#172033]">take home pay calculator UK</strong> to work out exactly what lands in your bank account each month, four weeks, week, day or hour. Built as a comprehensive <strong className="font-semibold text-[#172033]">pay after tax calculator</strong> for the 2026/27 tax year (6 April 2026 to 5 April 2027), it applies verified HMRC PAYE Income Tax bands across England, Wales, Northern Ireland and Scotland alongside Class 1 Employee National Insurance (8% main rate and 2% upper rate), workplace pension contributions and student loan deductions.
          </p>
          <p>
            In the UK, take-home pay—often called net salary—is what remains from your gross pay after statutory payroll deductions. Enter your annual salary, monthly wage or hourly rate, choose your UK tax region, add any annual bonus or overtime, select your pension arrangement (Salary Sacrifice, Net Pay or Relief at Source) including any employer pension match, and pick your student loan plan (Plan 1, Plan 2, Plan 4, Plan 5 or Postgraduate Loan). You can also enter a custom PAYE tax code such as 1257L, S1257L, BR, D0, NT or 0T, model taxable Benefits in Kind, apply the State Pension age NI exemption, or compare two job offers side by side.
          </p>
          <p>
            Unlike a basic uk pay after tax calculator that only estimates flat percentages, our uk take home pay calculator automatically models the £100,000 Personal Allowance taper (where the tax-free £12,570 allowance shrinks by £1 for every £2 earned up to £125,140), highlights your exact marginal deduction rate and effective tax rate, checks National Living Wage compliance (£12.71/hr) on salary sacrifice, and separates employee cash deductions from employer pension contributions so you can calculate take home pay accurately before accepting a job offer, pay rise or pension change.
          </p>
        </CollapsibleIntro>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#475569] sm:mt-3">
          <span>Last updated: {cfg.lastUpdated}</span>
          <span aria-hidden="true">·</span>
          <span>
            Rates for {cfg.effectiveFrom} to {cfg.effectiveTo}
          </span>
          <span aria-hidden="true">·</span>
          <span>2026/27 HMRC &amp; Scottish Income Tax</span>
        </div>
        <EditorialTrustBadge />
      </header>

      {/* 4. Interactive Calculator above the fold in reserved min-height container */}
      <section aria-label="Take home pay calculator" className="min-h-[420px] sm:min-h-[580px]">
        <noscript>
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-[#92400E]">
            JavaScript is disabled in your browser. Below is a static 2026/27 illustration for a £30,000 salary, plus full rate tables and example breakdowns further down the page.
          </div>
        </noscript>
        <Suspense fallback={<DefaultServerFallback workedResult={worked30k} />}>
          <Calculator />
        </Suspense>
      </section>

      <div className="mt-10 space-y-10">
        {/* 5. How much is my take home pay after tax? */}
        <section
          aria-labelledby="how-much-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="how-much-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            How much is my take home pay after tax?
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Your net salary depends on five payroll building blocks: your headline gross earnings (including bonuses), your PAYE tax code, where you live in the UK, how your pension contributions are deducted, and whether you repay a student loan. Unlike a basic salary calculator UK take home pay estimates only make sense when your pension method (salary sacrifice, net pay or relief at source) and regional tax bands are modelled accurately.
            </p>
            <p>
              Whether you want to calculate pay after tax on a full-time annual salary, compare a reduced-hours role with our{' '}
              <Link
                href="/part-time-salary-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                part time salary calculator
              </Link>
              , or check how{' '}
              <Link
                href="/student-loan-repayment-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                student loan repayments
              </Link>{' '}
              affect your monthly wage, this tool calculates every deduction with full precision before displaying yearly, monthly, four-weekly, weekly, daily and hourly pay. You can also treat this tool as a dedicated after tax pay calculator when weighing up a pay rise, bonus or pension increase near the £50,270 higher-rate threshold or the £100,000 Personal Allowance taper.
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Personal Allowance, tax codes (1257L) and the £100k taper
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                For 2026/27, the standard Personal Allowance is £12,570—shown on your payslip, P45, P60 or HMRC online account as tax code 1257L (or S1257L in Scotland). Above £100,000 adjusted net income, you lose £1 of allowance for every £2 earned, reaching £0 at £125,140 and creating a 60% marginal Income Tax rate (62% with 2% NI).
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Student loan repayment plans (Plans 1, 2, 4, 5 and Postgraduate)
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                In 2026/27, undergraduate plans deduct 9% above verified annual thresholds: Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 Scotland (£33,795) and Plan 5 (£25,000). Postgraduate Loans deduct 6% above £21,000 and run concurrently alongside an undergraduate plan if you hold both.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Workplace pensions, salary sacrifice and tax relief
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                Under auto-enrolment rules, minimum total pension contributions are 8% (5% employee, 3% employer). Employer contributions are paid on top of your salary, never deducted from take-home pay. Salary sacrifice reduces gross pay before tax, Employee NI and student loans, whereas Net Pay reduces taxable income and Relief at Source claims 20% from HMRC.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-base font-bold text-[#172033]">
                Bonuses, overtime and part-time earnings
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                Annual bonuses and overtime are added to your taxable pay and taxed at your marginal Income Tax rate, with Class 1 NI and student loan deductions assessed on earnings above each threshold. For part-time work, enter your actual pro-rata annual salary or hourly rate and weekly hours to calculate exact deductions.
              </p>
            </div>
          </div>
        </section>

        {/* 6. Worked £30,000 Example */}
        <section
          aria-labelledby="worked-example-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="worked-example-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Worked £30,000 example: step-by-step calculation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            To calculate take home pay manually—or verify how to calculate take home pay after taxes for the 2026/27 tax year—follow these four steps. Here is the exact worked calculation for a{' '}
            <strong className="text-[#172033]">{formatGBPWhole(worked30k.totalGrossPay)}</strong>{' '}
            annual salary in England, Wales or Northern Ireland on standard tax code{' '}
            <strong className="text-[#172033]">{worked30k.effectiveTaxCode}</strong> with no pension or student loan:
          </p>

          <ol className="mt-5 grid gap-4 sm:grid-cols-2">
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 1 · Subtract Personal Allowance</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                {formatGBPWhole(worked30k.totalGrossPay)} − {formatGBPWhole(worked30k.personalAllowance)} ={' '}
                <strong>{formatGBPWhole(worked30k.taxableIncome)} taxable income</strong>
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 2 · Calculate Income Tax (20% basic rate)</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                {formatGBPWhole(worked30k.taxableIncome)} × 20% ={' '}
                <strong>{formatGBP(worked30k.incomeTax)}/year</strong> ({formatGBP(worked30k.periods.incomeTax.monthly)}/month)
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 3 · Calculate Class 1 National Insurance (8%)</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                ({formatGBPWhole(worked30k.totalGrossPay)} − {formatGBPWhole(cfg.nationalInsurance.primaryThresholdAnnual)}) × 8% ={' '}
                <strong>{formatGBP(worked30k.nationalInsurance)}/year</strong> ({formatGBP(worked30k.periods.nationalInsurance.monthly)}/month)
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#ECFDF5]/60 p-4">
              <p className="text-xs font-semibold text-[#006B4E]">Step 4 · Subtract deductions for Net Take-Home Pay</p>
              <p className="mt-1 text-sm text-[#172033] tabular-nums">
                {formatGBPWhole(worked30k.totalGrossPay)} − {formatGBP(worked30k.incomeTax)} − {formatGBP(worked30k.nationalInsurance)} ={' '}
                <strong>{formatGBP(worked30k.takeHomePay)}/year</strong> ({formatGBP(worked30k.periods.takeHome.monthly)}/month)
              </p>
            </li>
          </ol>
        </section>

        {/* 7. 2026/27 Rates & Thresholds */}
        <RatesTables />

        {/* 8. Monthly take home pay examples */}
        <ExamplesTable />

        {/* 9. Take home pay calculator for teachers */}
        <section
          aria-labelledby="teachers-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="teachers-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Take home pay calculator for teachers
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            If you are looking for a take home pay calculator for teachers in England or Wales, your Teachers&apos; Pension Scheme (TPS) contributions use a tiered percentage based on your annual pensionable earnings rather than a flat rate. Crucially, TPS deductions operate under a{' '}
            <strong className="text-[#172033]">Net Pay arrangement</strong>: payroll deducts your pension contribution before Income Tax is calculated, automatically giving tax relief at your highest marginal rate (though National Insurance and Student Loan repayments are still assessed on gross pay before TPS).
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            To model your teacher salary accurately, select{' '}
            <a href="#pension-options" className="font-semibold text-[#005EB8] underline underline-offset-2">
              Net pay in the workplace pension options above
            </a>{' '}
            (or compare tax relief methods in our{' '}
            <Link
              href="/pension-tax-relief-calculator/"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              pension tax relief calculator
            </Link>
            ) and enter the 2026/27 Teachers&apos; Pension tier matching your pay scale:
          </p>

          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[360px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5">Annual pensionable salary (England &amp; Wales, 2026/27)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Member contribution rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {cfg.teachersPensionEAndW.map((tier) => (
                  <tr key={tier.label}>
                    <td className="px-4 py-2.5 text-[#172033]">{tier.label}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                      {(tier.rate * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 10. Scotland vs the rest of the UK */}
        <section
          aria-labelledby="scotland-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="scotland-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Scotland vs the rest of the UK
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            While National Insurance thresholds, Personal Allowance (£12,570) and the £100,000 taper apply across the whole UK, the Scottish Parliament sets six separate Income Tax bands ranging from 19% to 48%—compared with three bands (20%, 40% and 45%) in England, Wales and Northern Ireland. On a £30,000 salary, a Scottish taxpayer takes home{' '}
            <strong className="text-[#172033] tabular-nums">{formatGBP(compare30kScot.takeHomePay)}</strong>{' '}
            a year versus{' '}
            <strong className="text-[#172033] tabular-nums">{formatGBP(worked30k.takeHomePay)}</strong>{' '}
            in England—almost identical because the 19% Starter rate offsets the 21% Intermediate band. At £50,000, however, Scotland&apos;s 42% Higher rate starts at £43,663 rather than £50,270, leaving a Scottish resident with{' '}
            <strong className="text-[#172033] tabular-nums">{formatGBP(compare50kScot.takeHomePay)}</strong>/yr ({formatGBP(compare50kScot.periods.takeHome.monthly)}/month) compared with{' '}
            <strong className="text-[#172033] tabular-nums">{formatGBP(compare50kRuk.takeHomePay)}</strong>/yr ({formatGBP(compare50kRuk.periods.takeHome.monthly)}/month) elsewhere in the UK.
          </p>
        </section>

        {/* 11. Why is my payslip different from the calculator? */}
        <section
          aria-labelledby="payslip-diff-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="payslip-diff-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Why is my payslip different from the calculator?
          </h2>
          <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-[#475569] sm:grid-cols-2">
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <strong className="block text-[#172033]">Cumulative vs Week 1/Month 1 tax codes</strong>
              HMRC issues non-standard codes (ending in M1/W1, K codes or adjusted allowances) to collect underpaid tax from prior years or adjust for taxable work benefits.
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <strong className="block text-[#172033]">Salary sacrifice &amp; pre-tax perks</strong>
              Cycle-to-Work schemes, workplace nurseries, extra holiday purchases or electric vehicle leases reduce gross pay before Income Tax and NI are calculated. Estimate savings with our{' '}
              <Link
                href="/salary-sacrifice-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                salary sacrifice calculator
              </Link>
              .
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <strong className="block text-[#172033]">Per-period NI vs annual bonuses</strong>
              Employee Class 1 NI is assessed strictly per pay period rather than cumulatively across the tax year, so a large bonus month triggers only 2% NI above £4,189/month (see our{' '}
              <Link
                href="/national-insurance-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                National Insurance calculator
              </Link>
              ).
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <strong className="block text-[#172033]">Benefits in Kind (P11D / payrolled BIK)</strong>
              Private medical insurance or a company car raises your taxable income for Income Tax (and the £100k taper) without adding cash to your monthly payslip.
            </li>
          </ul>
        </section>

        {/* 12. FAQ Section */}
        <FaqSection />

        {/* 13. Related Calculators */}
        <RelatedCalculatorsSection
          items={relatedLinks}
          heading="Related calculators"
          subtitle="Explore related UK pay after tax calculator tools across tax, pensions and student finance:"
          columns={3}
          footerNote={`Calculated using ${formatPercent(cfg.incomeTax.rUK.bands[0].rate, 0)}/${formatPercent(cfg.incomeTax.rUK.bands[1].rate, 0)}/${formatPercent(cfg.incomeTax.rUK.bands[2].rate, 0)} UK Income Tax and ${formatPercent(cfg.nationalInsurance.mainRate, 0)}/${formatPercent(cfg.nationalInsurance.upperRate, 0)} Employee Class 1 NI thresholds for 2026/27.`}
        />

        {/* 14. Official Sources & Footer Disclaimer */}
        <section
          aria-labelledby="sources-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="sources-heading" className="text-xl font-bold tracking-tight text-[#172033]">
            Official 2026/27 UK tax sources &amp; assumptions
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            All thresholds on this page are verified for the 2026/27 tax year (6 April 2026 – 5 April 2027) using official GOV.UK and HMRC publications. Calculations assume Category A Employee National Insurance unless you tick the State Pension age exemption, cumulative PAYE tax codes, and annualised conversions (monthly = annual ÷ 12, weekly = annual ÷ 52).
          </p>
          <ul className="mt-3 grid gap-2 text-xs text-[#005EB8] sm:grid-cols-2">
            <li>
              <a
                href="https://www.gov.uk/income-tax-rates"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold hover:underline"
              >
                GOV.UK: Income Tax rates and Personal Allowances
              </a>
            </li>
            <li>
              <a
                href="https://www.gov.uk/scottish-income-tax"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold hover:underline"
              >
                GOV.UK: Scottish Income Tax rates
              </a>
            </li>
            <li>
              <a
                href="https://www.gov.uk/national-insurance-rates-letters"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold hover:underline"
              >
                GOV.UK: National Insurance rates and letters
              </a>
            </li>
            <li>
              <a
                href="https://www.gov.uk/repaying-your-student-loan/what-you-pay"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold hover:underline"
              >
                GOV.UK: Student loan repayment thresholds (Plans 1, 2, 4, 5 &amp; PG)
              </a>
            </li>
            <li>
              <a
                href="https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold hover:underline"
              >
                GOV.UK: Workplace pension minimum contributions
              </a>
            </li>
            <li>
              <a
                href="https://www.tax.service.gov.uk/estimate-paye-take-home-pay/your-pay"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold hover:underline"
              >
                HMRC: Estimate your Pay As You Earn (PAYE) take-home pay
              </a>
            </li>
          </ul>
        </section>

        <EditorialReviewCard subjectLabel="UK PAYE take-home pay, Income Tax, Class 1 NI & student loan calculations" />

        <footer className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 text-xs text-[#475569]">
          <strong className="text-[#172033]">Not tax advice:</strong> This calculator gives an estimate only based on 2026/27 HMRC and Scottish Income Tax rules and is not tax, legal or financial advice.
        </footer>
      </div>
    </main>
  );
}
