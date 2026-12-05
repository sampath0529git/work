import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildTakeHomeMetadata,
  buildWebApplicationJsonLd,
} from '@/lib/seo';
import { calcTakeHome } from '@/lib/tax/calc';
import { salaryToHourly } from '@/lib/wage/calc';
import {
  AGE_BAND_OPTIONS,
  ANNUAL_TO_HOURLY_SALARIES,
  parseSalarySlug,
} from '@/lib/wage/config';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatHourlyRate,
} from '@/lib/wage/format';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ salary: string }> {
  return ANNUAL_TO_HOURLY_SALARIES.map((salary) => ({ salary: String(salary) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ salary: string }>;
}): Promise<Metadata> {
  const { salary: rawSalary } = await params;
  const salary = parseSalarySlug(rawSalary);

  if (salary === null) {
    return buildTakeHomeMetadata({
      title: 'Salary Not Found | Hourly Wage Calculator UK',
      description: 'Convert any UK annual salary into an hourly, daily, weekly and monthly wage.',
      canonicalPath: '/hourly-wage-calculator/',
      indexable: false,
    });
  }

  const label = formatCurrencyWhole(salary);
  const res375 = salaryToHourly({ salary, hoursPerWeek: 37.5 });

  return buildTakeHomeMetadata({
    title: `${label} a Year is How Much per Hour? UK 2026/27`,
    description: `${label} a year equals ${formatHourlyRate(res375.hourlyRate)} an hour (${formatCurrency(res375.weeklyPay)}/week) on a 37.5-hour UK contract. Compare 35, 37.5 and 40 hour weeks and 52 vs 52.14 week formulas.`,
    canonicalPath: `/hourly-wage-calculator/annual-to-hourly/${salary}/`,
    indexable: true,
  });
}

function buildSalaryToHourlyCommentary(salary: number) {
  const res35 = salaryToHourly({ salary, hoursPerWeek: 35, weeksBasis: '52' });
  const res375 = salaryToHourly({ salary, hoursPerWeek: 37.5, weeksBasis: '52' });
  const res40 = salaryToHourly({ salary, hoursPerWeek: 40, weeksBasis: '52' });
  const resCalendar = salaryToHourly({ salary, hoursPerWeek: 37.5, weeksBasis: '52.14' });
  const resWorkedOnly = salaryToHourly({
    salary,
    hoursPerWeek: 37.5,
    weeksBasis: 'exclude-holiday',
  });
  const takeHome = calcTakeHome({ grossPay: salary, region: 'rUK' });
  const label = formatCurrencyWhole(salary);

  const minimumWageParagraph =
    res375.hourlyRate < 12.71
      ? `On a 37.5-hour week across 52 weeks, ${label} works out to ${formatHourlyRate(res375.hourlyRate)} per hour — which sits below the £12.71/hr 2026/27 National Living Wage for workers aged 21 and over. An adult salaried worker working 37.5 hours a week must earn at least £24,784.50/yr (or £26,436.80/yr for 40 hours/wk), meaning ${label} would only be legally compliant for workers aged 18–20, under-18 workers, first-year apprentices, or reduced part-time hours.`
      : salary < 50270
        ? `Dividing ${label} by 1,950 paid hours (37.5 hours across 52 weeks) gives ${formatHourlyRate(res375.hourlyRate)} per hour, clearing the £12.71 UK National Living Wage by ${formatHourlyRate(res375.hourlyRate - 12.71)}/hr. Even if your contract asks for 40 hours a week, the hourly equivalent (${formatHourlyRate(res40.hourlyRate)}/hr) remains safely compliant for adult employees aged 21 and over.`
        : `At ${label} a year, your derived hourly rate on a 37.5-hour week is ${formatHourlyRate(res375.hourlyRate)}/hr (${formatHourlyRate(res40.hourlyRate)}/hr on a 40-hour week). Because ${label} sits above the £50,270 UK higher-rate threshold, marginal overtime or bonus hours attract 40% Income Tax and 2% Employee National Insurance in England, Wales and Northern Ireland unless diverted into a workplace pension.`;

  const hoursAndBasisParagraph = `Your contracted hours and annual weeks formula noticeably affect the hourly rate on ${label}. At 35 hours per week, ${label} works out to ${formatHourlyRate(res35.hourlyRate)}/hr; at 37.5 hours per week it equals ${formatHourlyRate(res375.hourlyRate)}/hr; and at 40 hours per week it drops to ${formatHourlyRate(res40.hourlyRate)}/hr. Using exact 365-day calendar weeks (52.14 weeks) instead of 52 gives ${formatHourlyRate(resCalendar.hourlyRate)}/hr, whereas dividing strictly by 46.4 physically worked weeks (excluding 5.6 weeks statutory paid holiday) puts your rate per worked hour at ${formatHourlyRate(resWorkedOnly.hourlyRate)}/hr.`;

  const takeHomeParagraph = `Those figures represent gross pre-tax pay. Under standard 2026/27 PAYE tax code 1257L with no workplace pension or student loan deductions in England, Wales or Northern Ireland, a ${label} salary gives roughly ${formatCurrency(takeHome.takeHomePay)} net a year (${formatCurrency(takeHome.periods.takeHome.monthly)}/month, or roughly ${formatHourlyRate(takeHome.takeHomePay / 1950)}/hr take-home across 1,950 hours).`;

  return {
    minimumWageParagraph,
    hoursAndBasisParagraph,
    takeHomeParagraph,
    resCalendar,
    resWorkedOnly,
    takeHome,
  };
}

export default async function SalaryToHourlyPage({
  params,
}: {
  params: Promise<{ salary: string }>;
}) {
  const { salary: rawSalary } = await params;
  const salary = parseSalarySlug(rawSalary);
  if (salary === null) notFound();

  const label = formatCurrencyWhole(salary);
  const res35 = salaryToHourly({ salary, hoursPerWeek: 35 });
  const res375 = salaryToHourly({ salary, hoursPerWeek: 37.5 });
  const res40 = salaryToHourly({ salary, hoursPerWeek: 40 });
  const commentary = buildSalaryToHourlyCommentary(salary);

  const currentIdx = ANNUAL_TO_HOURLY_SALARIES.indexOf(salary);
  const nearbySalaries = ANNUAL_TO_HOURLY_SALARIES.slice(
    Math.max(0, currentIdx - 2),
    Math.min(ANNUAL_TO_HOURLY_SALARIES.length, currentIdx + 3),
  );

  const canonicalPath = `/hourly-wage-calculator/annual-to-hourly/${salary}/` as const;
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);

  const webAppSchema = buildWebApplicationJsonLd({
    name: `${label} a Year Hourly Rate Breakdown (2026/27)`,
    url: canonicalUrl,
    description: `${label} per year equals ${formatHourlyRate(res375.hourlyRate)} per hour at 37.5 hours per week.`,
  });
  const breadcrumbSchema = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Hourly Wage Calculator UK', path: '/hourly-wage-calculator/' },
    { name: `${label} to hourly`, path: canonicalPath },
  ]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={webAppSchema} />
      <JsonLd data={breadcrumbSchema} />

      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[#475569]">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-[#005EB8] hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/hourly-wage-calculator/" className="hover:text-[#005EB8] hover:underline">
              Hourly Wage Calculator UK
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-[#172033]" aria-current="page">
            {label} a year
          </li>
        </ol>
      </nav>

      <header className="mb-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 UK Pay Year · 52-week salary basis
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {label} a Year is How Much per Hour? (UK 2026/27)
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          On a standard 37.5-hour UK contract, {label} per year equals{' '}
          <strong className="text-[#172033] tabular-nums">{formatHourlyRate(res375.hourlyRate)}/hour</strong>{' '}
          ({formatCurrency(res375.weeklyPay)} per week or {formatCurrency(res375.monthlyPay)} per month gross).
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/60 p-4">
            <p className="text-xs font-medium text-[#006B4E]">Hourly (37.5h/wk)</p>
            <p className="mt-1 text-2xl font-bold text-[#006B4E] tabular-nums">
              {formatHourlyRate(res375.hourlyRate)}/hr
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Hourly (40h/wk)</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatHourlyRate(res40.hourlyRate)}/hr
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Weekly gross</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatCurrency(res375.weeklyPay)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Monthly gross</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatCurrency(res375.monthlyPay)}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/take-home-pay-calculator/?salary=${salary}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            Calculate take-home pay after tax on {label}
          </Link>
          <Link
            href={`/hourly-wage-calculator/?mode=salary-to-hourly&salary=${salary}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            Change weekly hours or weeks basis
          </Link>
        </div>
      </header>

      <div className="space-y-8">
        {/* Hours & Weeks Comparison Table */}
        <section
          aria-labelledby="salary-hours-table-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="salary-hours-table-heading" className="text-2xl font-bold text-[#172033]">
            {label} a year hourly rate across working weeks &amp; hours
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Pay period / basis</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">35 hrs / week</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">37.5 hrs / week</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">40 hrs / week</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                  <td className="px-4 py-2.5">Hourly (52 weeks)</td>
                  <td className="px-4 py-2.5 text-right">{formatHourlyRate(res35.hourlyRate)}/hr</td>
                  <td className="px-4 py-2.5 text-right text-[#006B4E]">
                    {formatHourlyRate(res375.hourlyRate)}/hr
                  </td>
                  <td className="px-4 py-2.5 text-right">{formatHourlyRate(res40.hourlyRate)}/hr</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Daily (5-day week)</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res35.dailyPay)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res375.dailyPay)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res40.dailyPay)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Weekly</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res35.weeklyPay)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res375.weeklyPay)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res40.weeklyPay)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Hourly (52.14 calendar weeks)</td>
                  <td className="px-4 py-2.5 text-right">
                    {formatHourlyRate(salaryToHourly({ salary, hoursPerWeek: 35, weeksBasis: '52.14' }).hourlyRate)}/hr
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {formatHourlyRate(commentary.resCalendar.hourlyRate)}/hr
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {formatHourlyRate(salaryToHourly({ salary, hoursPerWeek: 40, weeksBasis: '52.14' }).hourlyRate)}/hr
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Hourly excluding 5.6 wks holiday (46.4)</td>
                  <td className="px-4 py-2.5 text-right">
                    {formatHourlyRate(salaryToHourly({ salary, hoursPerWeek: 35, weeksBasis: 'exclude-holiday' }).hourlyRate)}/hr
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {formatHourlyRate(commentary.resWorkedOnly.hourlyRate)}/hr
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {formatHourlyRate(salaryToHourly({ salary, hoursPerWeek: 40, weeksBasis: 'exclude-holiday' }).hourlyRate)}/hr
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Minimum Wage Compliance Check */}
        <section
          aria-labelledby="salary-nmw-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="salary-nmw-heading" className="text-2xl font-bold text-[#172033]">
            Minimum wage check on {label} (37.5 hours/week)
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {AGE_BAND_OPTIONS.map((band) => {
              const check = salaryToHourly({
                salary,
                hoursPerWeek: 37.5,
                ageBand: band.id,
              }).minimumWage;
              return (
                <div
                  key={band.id}
                  className={`rounded-lg border p-4 ${
                    check.isCompliant
                      ? 'border-[#007958]/30 bg-[#ECFDF5]/40'
                      : 'border-amber-300 bg-amber-50'
                  }`}
                >
                  <p className="text-sm font-bold text-[#172033]">{band.label}</p>
                  <p className="mt-1 text-xs text-[#475569] tabular-nums">
                    Statutory floor (April 2026): <strong>{formatHourlyRate(check.statutoryRate)}/hr</strong> ·{' '}
                    {check.status === 'equal'
                      ? 'Exact legal minimum'
                      : check.isCompliant
                        ? `${formatHourlyRate(check.differencePerHour)}/hr above minimum`
                        : `${formatHourlyRate(Math.abs(check.differencePerHour))}/hr below minimum`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Detailed Editorial Guide */}
        <section
          aria-labelledby="salary-guide-heading"
          className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="salary-guide-heading" className="text-2xl font-bold text-[#172033]">
            Understanding a {label} salary per hour in 2026/27
          </h2>
          <p className="text-sm leading-relaxed text-[#475569]">
            {commentary.minimumWageParagraph}
          </p>
          <p className="text-sm leading-relaxed text-[#475569]">
            {commentary.hoursAndBasisParagraph}
          </p>
          <p className="text-sm leading-relaxed text-[#475569]">
            {commentary.takeHomeParagraph}
          </p>
        </section>

        {/* Nearby Salaries Comparison */}
        <section
          aria-labelledby="nearby-salaries-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="nearby-salaries-heading" className="text-2xl font-bold text-[#172033]">
            Compare nearby UK salaries per hour
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5">Annual salary</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Weekly</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Hourly (37.5h)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Hourly (40h)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {nearbySalaries.map((s) => {
                  const row375 = salaryToHourly({ salary: s, hoursPerWeek: 37.5 });
                  const row40 = salaryToHourly({ salary: s, hoursPerWeek: 40 });
                  const isCurrent = s === salary;
                  return (
                    <tr key={s} className={isCurrent ? 'bg-[#ECFDF5]/50 font-semibold' : ''}>
                      <td className="px-4 py-2.5">
                        {isCurrent ? (
                          <span className="text-[#172033]">{formatCurrencyWhole(s)} (selected)</span>
                        ) : (
                          <Link
                            href={`/hourly-wage-calculator/annual-to-hourly/${s}/`}
                            className="font-semibold text-[#005EB8] hover:underline"
                          >
                            {formatCurrencyWhole(s)} per hour
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatCurrency(row375.weeklyPay)}</td>
                      <td className="px-4 py-2.5 text-right text-[#006B4E]">
                        {formatHourlyRate(row375.hourlyRate)}/hr
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatHourlyRate(row40.hourlyRate)}/hr</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-[#475569]">
            <Link href="/hourly-wage-calculator/" className="font-semibold text-[#005EB8] hover:underline">
              ← Return to Hourly Wage Calculator UK
            </Link>
          </p>
        </section>

        <footer className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 text-xs text-[#475569]">
          This calculator gives an estimate before tax and National Insurance. It is not financial or legal advice.
        </footer>
      </div>
    </main>
  );
}
