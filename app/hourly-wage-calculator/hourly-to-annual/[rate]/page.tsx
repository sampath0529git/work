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
import { hourlyToEarnings } from '@/lib/wage/calc';
import {
  AGE_BAND_OPTIONS,
  HOURLY_TO_ANNUAL_RATES,
  formatRateSlug,
  parseRateSlug,
} from '@/lib/wage/config';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatHourlyRate,
} from '@/lib/wage/format';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ rate: string }> {
  return HOURLY_TO_ANNUAL_RATES.map((rate) => ({ rate: formatRateSlug(rate) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ rate: string }>;
}): Promise<Metadata> {
  const { rate: rawRate } = await params;
  const decoded = decodeURIComponent(rawRate);
  const rate = parseRateSlug(decoded);

  if (rate === null) {
    return buildTakeHomeMetadata({
      title: 'Hourly Rate Not Found | Hourly Wage Calculator UK',
      description: 'Convert any UK hourly wage into daily, weekly, monthly and annual gross pay.',
      canonicalPath: '/hourly-wage-calculator/',
      indexable: false,
    });
  }

  const slug = formatRateSlug(rate);
  const rateLabel = Number.isInteger(rate) ? `£${rate}` : formatHourlyRate(rate);
  const res375 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 37.5 });

  return buildTakeHomeMetadata({
    title: `${rateLabel} an Hour is How Much a Year? UK 2026/27`,
    description: `${formatHourlyRate(rate)} an hour equals ${formatCurrency(res375.totalAnnual)} a year (${formatCurrency(res375.totalMonthly)}/month) at 37.5 hours a week. Compare 35, 37.5 and 40 hour weeks and UK minimum wage rules.`,
    canonicalPath: `/hourly-wage-calculator/hourly-to-annual/${slug}/`,
    indexable: true,
  });
}

function buildHourlyCommentary(rate: number) {
  const res35 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 35 });
  const res375 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 37.5 });
  const res40 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 40 });
  const withHoliday = hourlyToEarnings({
    hourlyRate: rate,
    hoursPerWeek: 37.5,
    holidayPayMode: 'accrual-12-07',
  });
  const takeHome375 = calcTakeHome({ grossPay: res375.totalAnnual, region: 'rUK' });
  const rateStr = formatHourlyRate(rate);

  const wagePositionParagraph =
    rate < 12.71
      ? `At ${rateStr} an hour, your hourly rate sits below the £12.71 UK National Living Wage for workers aged 21 and over (effective from 1 April 2026). However, ${rateStr}/hr is lawful if you fall under a younger statutory pay band: it ${rate >= 10.85 ? 'exceeds' : 'should be checked against'} the £10.85/hr rate for 18 to 20 year olds and exceeds the £8.00/hr statutory minimum for under-18 workers and eligible first-year apprentices.`
      : rate < 15
        ? `An hourly pay rate of ${rateStr} puts you ${(rate - 12.71).toFixed(2) === '0.00' ? 'directly on' : `£${(rate - 12.71).toFixed(2)}/hr above`} the 2026/27 UK National Living Wage of £12.71/hr for workers aged 21 and over. Bear in mind that the statutory adult minimum wage is already announced to rise to £13.21/hr from 1 April 2027, so reviewing annual progression helps ensure your hourly rate stays comfortably ahead of inflation.`
        : rate < 25
          ? `Earning ${rateStr} per hour places you comfortably above the £12.71 UK National Living Wage (+£${(rate - 12.71).toFixed(2)}/hr above the 21+ floor). On a standard 37.5-hour week over 52 paid weeks, your annual gross income reaches ${formatCurrency(res375.totalAnnual)}, placing your earnings in the core 20% basic-rate UK Income Tax band alongside 8% Employee Class 1 National Insurance.`
          : `At ${rateStr} an hour, a full-time 37.5-hour week produces ${formatCurrency(res375.totalAnnual)} per year — ${res375.totalAnnual > 50270 ? `pushing part of your income above the £50,270 higher-rate UK tax threshold (where Income Tax rises from 20% to 40% while Employee NI drops from 8% to 2%)` : `positioning you close to the £50,270 higher-rate tax threshold`}. That makes workplace pension salary sacrifice worth comparing before accepting extra shifts.`;

  const hoursComparisonParagraph = `Weekly working hours make a huge difference to annual income at ${rateStr} an hour. Over 52 paid weeks, working 35 hours per week yields ${formatCurrency(res35.totalAnnual)} a year (${formatCurrency(res35.totalMonthly)} per calendar month), a standard 37.5-hour week yields ${formatCurrency(res375.totalAnnual)} (${formatCurrency(res375.totalMonthly)}/month), and a 40-hour full-time week lifts annual gross earnings to ${formatCurrency(res40.totalAnnual)} (${formatCurrency(res40.totalMonthly)}/month) — a ${formatCurrency(res40.totalAnnual - res35.totalAnnual)} gap between 35-hour and 40-hour contracts. Remember to subtract unpaid lunch breaks (typically 30 minutes a day, or 2.5 hours weekly) before multiplying.`;

  const holidayAndTaxParagraph = `If you work on an irregular-hours or part-year contract receiving rolled-up 12.07% statutory holiday pay alongside your hourly wage, ${rateStr}/hr rises to an effective rate of ${formatHourlyRate(withHoliday.effectiveHourlyRate)}/hr, increasing 37.5-hour annual earnings to ${formatCurrency(withHoliday.totalAnnual)}. For standard 37.5-hour PAYE employment in England, Wales or Northern Ireland on tax code 1257L with no pension or student loan, ${formatCurrency(res375.totalAnnual)} gross translates to roughly ${formatCurrency(takeHome375.takeHomePay)} take-home pay a year (${formatCurrency(takeHome375.periods.takeHome.monthly)}/month).`;

  return {
    wagePositionParagraph,
    hoursComparisonParagraph,
    holidayAndTaxParagraph,
    takeHome375,
  };
}

export default async function HourlyRatePage({
  params,
}: {
  params: Promise<{ rate: string }>;
}) {
  const { rate: rawRate } = await params;
  const decoded = decodeURIComponent(rawRate);
  const rate = parseRateSlug(decoded);
  if (rate === null) notFound();

  const slug = formatRateSlug(rate);
  const rateLabel = Number.isInteger(rate) ? `£${rate}` : formatHourlyRate(rate);
  const rateFormatted = formatHourlyRate(rate);

  const res35 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 35 });
  const res375 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 37.5 });
  const res40 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 40 });
  const commentary = buildHourlyCommentary(rate);

  const currentIdx = HOURLY_TO_ANNUAL_RATES.findIndex((r) => Math.abs(r - rate) < 0.001);
  const nearbyRates = HOURLY_TO_ANNUAL_RATES.slice(
    Math.max(0, currentIdx - 2),
    Math.min(HOURLY_TO_ANNUAL_RATES.length, currentIdx + 3),
  );

  const canonicalPath = `/hourly-wage-calculator/hourly-to-annual/${slug}/` as const;
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);

  const webAppSchema = buildWebApplicationJsonLd({
    name: `${rateLabel} an Hour Annual Salary Breakdown (2026/27)`,
    url: canonicalUrl,
    description: `${rateFormatted} per hour equals ${formatCurrency(res375.totalAnnual)} per year on a 37.5-hour UK contract.`,
  });
  const breadcrumbSchema = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Hourly Wage Calculator UK', path: '/hourly-wage-calculator/' },
    { name: `${rateFormatted} an hour`, path: canonicalPath },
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
            {rateFormatted} an hour
          </li>
        </ol>
      </nav>

      <header className="mb-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 UK Pay Year · 52 paid weeks
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {rateFormatted} an Hour is How Much a Year? (UK 2026/27)
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          On a standard 37.5-hour UK week, {rateFormatted}/hour works out to{' '}
          <strong className="text-[#172033] tabular-nums">{formatCurrency(res375.totalAnnual)}</strong>{' '}
          a year before tax ({formatCurrency(res375.totalMonthly)} per month).
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/60 p-4">
            <p className="text-xs font-medium text-[#006B4E]">Annual (37.5h/wk)</p>
            <p className="mt-1 text-2xl font-bold text-[#006B4E] tabular-nums">
              {formatCurrency(res375.totalAnnual)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Monthly (37.5h/wk)</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatCurrency(res375.totalMonthly)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Weekly (37.5h/wk)</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatCurrency(res375.totalWeekly)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Est. take-home / mo</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatCurrency(commentary.takeHome375.periods.takeHome.monthly)}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/take-home-pay-calculator/?salary=${Math.round(res375.totalAnnual)}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            See take-home pay after tax on {formatCurrencyWhole(Math.round(res375.totalAnnual))}
          </Link>
          <Link
            href={`/hourly-wage-calculator/?rate=${Number.isInteger(rate) ? String(rate) : rate.toFixed(2)}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            Adjust hours, overtime or breaks
          </Link>
        </div>
      </header>

      <div className="space-y-8">
        {/* 35h / 37.5h / 40h Comparison Table */}
        <section
          aria-labelledby="hours-breakdown-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="hours-breakdown-heading" className="text-2xl font-bold text-[#172033]">
            {rateFormatted} an hour by working week length (35h vs 37.5h vs 40h)
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Pay period</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">35 hrs / week</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">37.5 hrs / week</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">40 hrs / week</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Daily (5-day week)</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res35.totalDaily)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">{formatCurrency(res375.totalDaily)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res40.totalDaily)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Weekly</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res35.totalWeekly)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">{formatCurrency(res375.totalWeekly)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res40.totalWeekly)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">4-weekly</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res35.totalFourWeekly)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">{formatCurrency(res375.totalFourWeekly)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res40.totalFourWeekly)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Monthly (annual ÷ 12)</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res35.totalMonthly)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">{formatCurrency(res375.totalMonthly)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res40.totalMonthly)}</td>
                </tr>
                <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                  <td className="px-4 py-2.5">Annual gross (52 weeks)</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res35.totalAnnual)}</td>
                  <td className="px-4 py-2.5 text-right text-[#006B4E]">{formatCurrency(res375.totalAnnual)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(res40.totalAnnual)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Minimum Wage Band Check */}
        <section
          aria-labelledby="nmw-check-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="nmw-check-heading" className="text-2xl font-bold text-[#172033]">
            How {rateFormatted}/hr compares to 2026/27 UK minimum wage
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {AGE_BAND_OPTIONS.map((band) => {
              const check = hourlyToEarnings({ hourlyRate: rate, ageBand: band.id }).minimumWage;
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
          aria-labelledby="rate-guide-heading"
          className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="rate-guide-heading" className="text-2xl font-bold text-[#172033]">
            Understanding {rateFormatted} an hour in the UK
          </h2>
          <p className="text-sm leading-relaxed text-[#475569]">
            {commentary.wagePositionParagraph}
          </p>
          <p className="text-sm leading-relaxed text-[#475569]">
            {commentary.hoursComparisonParagraph}
          </p>
          <p className="text-sm leading-relaxed text-[#475569]">
            {commentary.holidayAndTaxParagraph}
          </p>
        </section>

        {/* Nearby Hourly Rates Comparison */}
        <section
          aria-labelledby="nearby-rates-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="nearby-rates-heading" className="text-2xl font-bold text-[#172033]">
            Compare nearby UK hourly rates
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5">Hourly wage</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Weekly (37.5h)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Monthly (37.5h)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Annual (37.5h)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {nearbyRates.map((r) => {
                  const row = hourlyToEarnings({ hourlyRate: r, hoursPerWeek: 37.5 });
                  const rSlug = formatRateSlug(r);
                  const isCurrent = Math.abs(r - rate) < 0.001;
                  return (
                    <tr key={rSlug} className={isCurrent ? 'bg-[#ECFDF5]/50 font-semibold' : ''}>
                      <td className="px-4 py-2.5">
                        {isCurrent ? (
                          <span className="text-[#172033]">{formatHourlyRate(r)}/hr (selected)</span>
                        ) : (
                          <Link
                            href={`/hourly-wage-calculator/hourly-to-annual/${rSlug}/`}
                            className="font-semibold text-[#005EB8] hover:underline"
                          >
                            {formatHourlyRate(r)} an hour
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatCurrency(row.totalWeekly)}</td>
                      <td className="px-4 py-2.5 text-right">{formatCurrency(row.totalMonthly)}</td>
                      <td className="px-4 py-2.5 text-right text-[#006B4E]">
                        {formatCurrency(row.totalAnnual)}
                      </td>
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
