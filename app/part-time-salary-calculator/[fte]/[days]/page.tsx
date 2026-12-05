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
import { proRataSalary } from '@/lib/wage/calc';
import {
  AGE_BAND_OPTIONS,
  DEFAULT_FT_DAYS,
  DEFAULT_FT_HOURS,
  PART_TIME_DAYS,
  PART_TIME_FTE_SALARIES,
  STATUTORY_HOLIDAY_CAP_DAYS,
  parsePartTimeDaysSlug,
  parsePartTimeFteSlug,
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

export const dynamicParams = false;

export function generateStaticParams(): Array<{ fte: string; days: string }> {
  const params: Array<{ fte: string; days: string }> = [];
  for (const fte of PART_TIME_FTE_SALARIES) {
    for (const days of PART_TIME_DAYS) {
      params.push({ fte: String(fte), days: String(days) });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ fte: string; days: string }>;
}): Promise<Metadata> {
  const { fte: rawFte, days: rawDays } = await params;
  const fte = parsePartTimeFteSlug(rawFte);
  const days = parsePartTimeDaysSlug(rawDays);

  if (fte === null || days === null) {
    return buildTakeHomeMetadata({
      title: 'Part Time Salary Breakdown Not Found | My Work Calculators',
      description: 'Work out your UK pro rata part-time salary by full-time salary and days worked.',
      canonicalPath: '/part-time-salary-calculator/',
      indexable: false,
    });
  }

  const res = proRataSalary({
    fullTimeSalary: fte,
    basis: 'days',
    fullTimeDays: DEFAULT_FT_DAYS,
    partTimeDays: days,
  });

  const fteLabel = formatCurrencyWhole(fte);
  const ptLabel = formatCurrencyWhole(res.annualSalary);
  const dayWord = days === 1 ? 'Day' : 'Days';

  return buildTakeHomeMetadata({
    title: `${fteLabel} Pro Rata for ${days} ${dayWord} a Week (${ptLabel}) | UK 2026/27`,
    description: `${fteLabel} full-time at ${days} ${days === 1 ? 'day' : 'days'} a week equals ${ptLabel}/year (${formatCurrency(res.monthlyPay)}/month) pro rata in the UK, plus ${formatDays(res.holidayEntitlement.days)} days statutory holiday.`,
    canonicalPath: `/part-time-salary-calculator/${fte}/${days}/`,
    indexable: true,
  });
}

function buildPartTimeCommentary(fte: number, days: number) {
  const res = proRataSalary({
    fullTimeSalary: fte,
    basis: 'days',
    fullTimeDays: DEFAULT_FT_DAYS,
    partTimeDays: days,
    fullTimeHours: DEFAULT_FT_HOURS,
  });
  const res35 = proRataSalary({
    fullTimeSalary: fte,
    basis: 'days',
    fullTimeDays: DEFAULT_FT_DAYS,
    partTimeDays: days,
    fullTimeHours: 35,
  });
  const res40 = proRataSalary({
    fullTimeSalary: fte,
    basis: 'days',
    fullTimeDays: DEFAULT_FT_DAYS,
    partTimeDays: days,
    fullTimeHours: 40,
  });
  const termTime39 = proRataSalary({
    fullTimeSalary: fte,
    basis: 'days',
    fullTimeDays: DEFAULT_FT_DAYS,
    partTimeDays: days,
    weeksWorked: 39,
  });

  const fteLabel = formatCurrencyWhole(fte);
  const annualLabel = formatCurrency(res.annualSalary);
  const dayLabel = days === 1 ? '1 day' : `${days} days`;
  const pctLabel = formatFtePercent(res.fteFraction);

  const taxAndNiBandParagraph =
    res.annualSalary <= 12570
      ? `Because your ${annualLabel} pro rata annual pay for ${dayLabel} a week on ${fteLabel} FTE sits at or below the £12,570 UK Personal Allowance and Class 1 National Insurance threshold for 2026/27, an employee on standard tax code 1257L (or Scottish S1257L) pays £0 Income Tax and £0 Employee National Insurance on this role alone. However, if you hold a second part-time job, HMRC splits your tax allowance across employers and normally issues a BR (20%) code on the second role.`
      : res.annualSalary <= 50270
        ? `At ${annualLabel} a year (${formatCurrency(res.monthlyPay)}/month), working ${dayLabel} a week keeps your earnings inside the UK basic-rate tax band above the £12,570 tax-free Personal Allowance. Because full-time ${fteLabel} staff pay marginal Income Tax and 8% Employee NI across a larger portion of their salary, dropping to ${pctLabel} FTE lowers your effective tax rate so you take home more than ${pctLabel} of a full-time worker’s net pay.`
        : `Even on a ${dayLabel}-a-week schedule (${pctLabel} FTE), ${fteLabel} full-time produces ${annualLabel} a year — keeping your pro rata gross salary above the £50,270 UK higher-rate threshold in England, Wales and Northern Ireland. Switching to part-time hours on a senior salary reduces how much income is taxed at 40% (or 42%/45% in Scotland), making workplace pension contributions and take-home modelling especially valuable.`;

  const pensionAndMinimumWageParagraph =
    res.annualSalary < 10000
      ? `On the statutory payroll checks, earning ${annualLabel} a year is slightly below the £10,000 workplace pension automatic enrolment earnings trigger in 2026/27 — meaning your employer does not have to enrol you automatically, though above £6,240 you retain a statutory right to opt in and receive employer contributions. Under minimum wage law, dividing ${fteLabel} across a 37.5-hour FTE baseline equals ${formatHourlyRate(res.hourlyRate)}/hr (${formatHourlyRate(res40.hourlyRate)}/hr on a 40-hour contract).`
      : `Because ${annualLabel} exceeds the £10,000 automatic enrolment trigger for 2026/27, eligible UK employees aged 22 to State Pension age are automatically enrolled into their employer’s workplace pension scheme unless they opt out. Checking minimum wage compliance on ${fteLabel} gives ${formatHourlyRate(res.hourlyRate)}/hr based on a standard 37.5-hour baseline (${formatHourlyRate(res40.hourlyRate)}/hr on a 40-hour full-time week), ${res.minimumWage.isCompliant ? `comfortably clearing the £12.71/hr National Living Wage.` : `which sits below the £12.71/hr National Living Wage for workers aged 21+ and requires checking your age band or contracted hours.`}`;

  const holidayAndScheduleParagraph =
    days <= 2
      ? `Working ${dayLabel} a week (${formatHours(res.partTimeHours)} hours on a 37.5h full-time benchmark) qualifies you for ${formatDays(res.holidayEntitlement.days)} days (${formatHours(res.holidayEntitlement.hours)} hours) of statutory paid annual leave across a full leave year. On a 1- or 2-day schedule you are particularly likely to avoid Monday bank holidays if you work later in the week, so HR normally calculates your full pro-rata bank holiday allowance in hours and credits it to your leave pot. If your role is also term-time only across 39 school weeks, annual gross pay adjusts to ${formatCurrency(termTime39.annualSalary)} (${formatCurrency(termTime39.monthlyPay)}/month spread over 12 months).`
      : `On ${dayLabel} a week (${formatHours(res.partTimeHours)} hours out of 37.5 full-time hours), your 5.6-week statutory holiday entitlement is ${formatDays(res.holidayEntitlement.days)} days (${formatHours(res.holidayEntitlement.hours)} hours) per year, versus ${STATUTORY_HOLIDAY_CAP_DAYS} days for full-time staff. If you regularly work Mondays and your employer deducts public holidays from annual leave, make sure your HR team gives you the pro-rata bank holiday share matching ${pctLabel} FTE rather than docking extra paid shifts. On a 39-week school term-time contract, this ${dayLabel}-a-week schedule pays ${formatCurrency(termTime39.annualSalary)} per year.`;

  const fullTimeHoursAndLoansParagraph =
    res.annualSalary < 26900
      ? `When comparing job offers, remember that day-based pro rata pay (${annualLabel}) stays identical whether full-time staff work 35, 37.5 or 40 hours a week, whereas the implied hourly rate shifts from ${formatHourlyRate(res35.hourlyRate)}/hr (35h base) to ${formatHourlyRate(res.hourlyRate)}/hr (37.5h base) and ${formatHourlyRate(res40.hourlyRate)}/hr (40h base). In 2026/27, earning ${annualLabel} also keeps you below the Plan 1 (£26,900), Plan 2 (£29,385) and Plan 4 (£33,795) student loan thresholds unless a large monthly bonus pushes a single pay period over £2,241.66.`
      : `Comparing the underlying full-time hours matters if you pick up extra shifts: while ${dayLabel} out of 5 always pays ${annualLabel} a year on ${fteLabel} FTE, a 35-hour contract values each paid hour at ${formatHourlyRate(res35.hourlyRate)}/hr compared with ${formatHourlyRate(res.hourlyRate)}/hr on a 37.5-hour contract or ${formatHourlyRate(res40.hourlyRate)}/hr on a 40-hour week. Because ${annualLabel} sits above the Plan 1 (£26,900) and Plan 5 (£25,000) student loan thresholds, 9% repayments apply strictly to earnings over your plan’s limit.`;

  return {
    res,
    res35,
    res40,
    termTime39,
    taxAndNiBandParagraph,
    pensionAndMinimumWageParagraph,
    holidayAndScheduleParagraph,
    fullTimeHoursAndLoansParagraph,
  };
}

export default async function PartTimeFteDaysPage({
  params,
}: {
  params: Promise<{ fte: string; days: string }>;
}) {
  const { fte: rawFte, days: rawDays } = await params;
  const fte = parsePartTimeFteSlug(rawFte);
  const days = parsePartTimeDaysSlug(rawDays);
  if (fte === null || days === null) notFound();

  const {
    res,
    res40,
    termTime39,
    taxAndNiBandParagraph,
    pensionAndMinimumWageParagraph,
    holidayAndScheduleParagraph,
    fullTimeHoursAndLoansParagraph,
  } = buildPartTimeCommentary(fte, days);

  const fteLabel = formatCurrencyWhole(fte);
  const dayLabel = days === 1 ? '1 day' : `${days} days`;
  const roundedProRataAnnual = Math.max(0, Math.round(res.annualSalary));

  const currentIdx = PART_TIME_FTE_SALARIES.indexOf(fte);
  const nearbySalaries = PART_TIME_FTE_SALARIES.slice(
    Math.max(0, currentIdx - 2),
    Math.min(PART_TIME_FTE_SALARIES.length, currentIdx + 3),
  );

  const canonicalPath = `/part-time-salary-calculator/${fte}/${days}/` as const;
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);

  const webAppSchema = buildWebApplicationJsonLd({
    name: `${fteLabel} Pro Rata for ${dayLabel} a Week (2026/27)`,
    url: canonicalUrl,
    description: `${fteLabel} FTE at ${dayLabel} out of 5 equals ${formatCurrency(res.annualSalary)} pro rata per year.`,
  });
  const breadcrumbSchema = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Part Time Salary Calculator UK', path: '/part-time-salary-calculator/' },
    { name: `${fteLabel} FTE · ${dayLabel}/wk`, path: canonicalPath },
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
            <Link
              href="/part-time-salary-calculator/"
              className="hover:text-[#005EB8] hover:underline"
            >
              Part Time Salary Calculator UK
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-[#172033]" aria-current="page">
            {fteLabel} FTE ({dayLabel}/week)
          </li>
        </ol>
      </nav>

      <header className="mb-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 UK Pro Rata Breakdown · {formatFteFraction(res.fteFraction)} FTE (
          {formatFtePercent(res.fteFraction)})
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {fteLabel} Pro Rata for {dayLabel} a Week (UK 2026/27)
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Working {dayLabel} out of a standard 5-day week on a {fteLabel} full-time equivalent salary equals{' '}
          <strong className="text-[#172033] tabular-nums">{formatCurrency(res.annualSalary)}</strong> per year gross ({formatCurrency(res.monthlyPay)} per month or{' '}
          {formatCurrency(res.weeklyPay)} per week before Income Tax and National Insurance).
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/60 p-4">
            <p className="text-xs font-medium text-[#006B4E]">Pro rata annual</p>
            <p className="mt-1 text-2xl font-bold text-[#006B4E] tabular-nums">
              {formatCurrency(res.annualSalary)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Monthly gross</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatCurrency(res.monthlyPay)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Hourly (37.5h base)</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatHourlyRate(res.hourlyRate)}/hr
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Holiday (5.6 wks)</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatDays(res.holidayEntitlement.days)} days
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {/* Query params ?pay=&period=annual match /components/Calculator.tsx */}
          <Link
            href={`/take-home-pay-calculator/?pay=${roundedProRataAnnual}&period=annual`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            Calculate take-home pay on {formatCurrencyWhole(roundedProRataAnnual)}
          </Link>
          <Link
            href={`/part-time-salary-calculator/?basis=days&fte=${fte}&ptDays=${days}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            Adjust hours, days or term-time weeks
          </Link>
        </div>
      </header>

      <div className="space-y-8">
        {/* All Days Comparison for This FTE */}
        <section
          aria-labelledby="fte-days-comparison-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="fte-days-comparison-heading" className="text-2xl font-bold text-[#172033]">
            {fteLabel} FTE salary compared across 1 to 4 days a week
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Days worked</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Hours (37.5h base)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Pro rata annual</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Monthly gross</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Weekly gross</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Holiday days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {PART_TIME_DAYS.map((d) => {
                  const row = proRataSalary({
                    fullTimeSalary: fte,
                    basis: 'days',
                    fullTimeDays: DEFAULT_FT_DAYS,
                    partTimeDays: d,
                  });
                  const isCurrent = d === days;
                  return (
                    <tr key={d} className={isCurrent ? 'bg-[#ECFDF5]/60 font-semibold' : ''}>
                      <td className="px-4 py-2.5">
                        {isCurrent ? (
                          <span className="text-[#172033]">
                            {d} {d === 1 ? 'day' : 'days'} ({formatFtePercent(row.fteFraction)}) — selected
                          </span>
                        ) : (
                          <Link
                            href={`/part-time-salary-calculator/${fte}/${d}/`}
                            className="font-semibold text-[#005EB8] hover:underline"
                          >
                            {d} {d === 1 ? 'day' : 'days'} ({formatFtePercent(row.fteFraction)})
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatHours(row.partTimeHours)} hrs</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                        {formatCurrency(row.annualSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatCurrency(row.monthlyPay)}</td>
                      <td className="px-4 py-2.5 text-right">{formatCurrency(row.weeklyPay)}</td>
                      <td className="px-4 py-2.5 text-right">
                        {formatDays(row.holidayEntitlement.days)} days
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#475569] tabular-nums">
            Term-time option (39 working weeks at {dayLabel}/week):{' '}
            <strong className="text-[#172033]">{formatCurrency(termTime39.annualSalary)}/year</strong>{' '}
            ({formatCurrency(termTime39.monthlyPay)}/month spread over 12 months). Hourly equivalent on a 40-hour full-time week:{' '}
            <strong className="text-[#172033]">{formatHourlyRate(res40.hourlyRate)}/hr</strong>.
          </p>
        </section>

        {/* Minimum Wage Compliance Check */}
        <section
          aria-labelledby="pt-nmw-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="pt-nmw-heading" className="text-2xl font-bold text-[#172033]">
            National Minimum Wage check on {fteLabel} ({dayLabel}/week)
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {AGE_BAND_OPTIONS.map((band) => {
              const check = proRataSalary({
                fullTimeSalary: fte,
                basis: 'days',
                fullTimeDays: DEFAULT_FT_DAYS,
                partTimeDays: days,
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
                    Hourly equivalent: <strong>{formatHourlyRate(check.effectiveHourlyRate)}/hr</strong> · Floor (1 Apr 2026):{' '}
                    <strong>{formatHourlyRate(check.statutoryRate)}/hr</strong> ·{' '}
                    {check.status === 'equal'
                      ? 'Exact statutory minimum'
                      : check.isCompliant
                        ? `${formatHourlyRate(check.differencePerHour)}/hr above minimum`
                        : `${formatHourlyRate(Math.abs(check.differencePerHour))}/hr below minimum`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Detailed Editorial Guide (300+ unique words per route) */}
        <section
          aria-labelledby="pt-editorial-guide-heading"
          className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="pt-editorial-guide-heading" className="text-2xl font-bold text-[#172033]">
            What {fteLabel} pro rata for {dayLabel} a week means for tax, pensions &amp; holiday
          </h2>
          <p className="text-sm leading-relaxed text-[#475569]">{taxAndNiBandParagraph}</p>
          <p className="text-sm leading-relaxed text-[#475569]">{pensionAndMinimumWageParagraph}</p>
          <p className="text-sm leading-relaxed text-[#475569]">{holidayAndScheduleParagraph}</p>
          <p className="text-sm leading-relaxed text-[#475569]">{fullTimeHoursAndLoansParagraph}</p>
        </section>

        {/* Nearby FTE Salaries */}
        <section
          aria-labelledby="nearby-fte-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="nearby-fte-heading" className="text-2xl font-bold text-[#172033]">
            Compare nearby FTE salaries for {dayLabel} a week
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5">Full-time salary (FTE)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                    {dayLabel}/week annual
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Monthly gross</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Hourly (37.5h base)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {nearbySalaries.map((s) => {
                  const row = proRataSalary({
                    fullTimeSalary: s,
                    basis: 'days',
                    fullTimeDays: DEFAULT_FT_DAYS,
                    partTimeDays: days,
                  });
                  const isCurrent = s === fte;
                  return (
                    <tr key={s} className={isCurrent ? 'bg-[#ECFDF5]/50 font-semibold' : ''}>
                      <td className="px-4 py-2.5">
                        {isCurrent ? (
                          <span className="text-[#172033]">{formatCurrencyWhole(s)} (selected)</span>
                        ) : (
                          <Link
                            href={`/part-time-salary-calculator/${s}/${days}/`}
                            className="font-semibold text-[#005EB8] hover:underline"
                          >
                            {formatCurrencyWhole(s)} for {dayLabel}
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                        {formatCurrency(row.annualSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatCurrency(row.monthlyPay)}</td>
                      <td className="px-4 py-2.5 text-right">
                        {formatHourlyRate(row.hourlyRate)}/hr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-[#475569]">
            <Link
              href="/part-time-salary-calculator/"
              className="font-semibold text-[#005EB8] hover:underline"
            >
              ← Return to Part Time Salary Calculator UK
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
