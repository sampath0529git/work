import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildSalaryPageMetaDescription,
  buildTakeHomeMetadata,
  buildWebApplicationJsonLd,
} from '@/lib/seo';
import { calcTakeHome } from '@/lib/tax/calc';
import { DEFAULT_TAX_YEAR, PROGRAMMATIC_SALARIES, TAX_YEARS } from '@/lib/tax/config';
import { formatGBP, formatGBPWhole, formatPercent, formatSalarySlugLabel } from '@/lib/tax/format';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ salary: string }> {
  return PROGRAMMATIC_SALARIES.map((salary) => ({ salary: String(salary) }));
}

function parseSalaryParam(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number.parseInt(raw, 10);
  if (!PROGRAMMATIC_SALARIES.includes(num)) return null;
  return num;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ salary: string }>;
}): Promise<Metadata> {
  const { salary: rawSalary } = await params;
  const salary = parseSalaryParam(rawSalary);
  if (salary === null) {
    return buildTakeHomeMetadata({
      title: 'Salary Not Found | Take Home Pay Calculator UK',
      description: 'Calculate your UK 2026/27 take-home pay.',
      canonicalPath: '/take-home-pay-calculator/',
      indexable: false,
    });
  }

  const res = calcTakeHome({ grossPay: salary, region: 'rUK' });
  const label = formatSalarySlugLabel(salary);
  return buildTakeHomeMetadata({
    title: `${label} After Tax UK 2026/27 | Take Home Pay`,
    description: buildSalaryPageMetaDescription(salary, res.periods.takeHome.monthly),
    canonicalPath: `/take-home-pay-calculator/${salary}/`,
    indexable: true,
  });
}

function buildSalaryBandCommentary(salary: number): {
  bandSummary: string;
  taxDetailParagraph: string;
  pensionAndLoanParagraph: string;
  scotlandParagraph: string;
} {
  const ruk = calcTakeHome({ grossPay: salary, region: 'rUK' });
  const scot = calcTakeHome({ grossPay: salary, region: 'scotland' });
  const with5PctPension = calcTakeHome({
    grossPay: salary,
    region: 'rUK',
    pension: { type: 'salary-sacrifice', mode: 'percent', value: 5 },
  });
  const cfg = TAX_YEARS[DEFAULT_TAX_YEAR];
  const label = formatSalarySlugLabel(salary);
  const pensionSavings = with5PctPension.takeHomePay - (salary - salary * 0.05);
  const netCostOf5Pct = ruk.takeHomePay - with5PctPension.takeHomePay;

  if (salary <= 20000) {
    return {
      bandSummary: 'Entry basic-rate earner keeping most of gross pay',
      taxDetailParagraph: `On a ${label} annual salary in 2026/27, you sit comfortably inside the 20% basic-rate Income Tax bracket across England, Wales and Northern Ireland. Your first ${formatGBPWhole(cfg.personalAllowance.standard)} is completely tax-free under tax code 1257L, leaving just ${formatGBPWhole(ruk.taxableIncome)} subject to Income Tax (${formatGBP(ruk.incomeTax)}/year) and Employee Class 1 National Insurance at 8% above ${formatGBPWhole(cfg.nationalInsurance.primaryThresholdAnnual)} (${formatGBP(ruk.nationalInsurance)}/year). Together, taxes take only ${formatPercent(ruk.effectiveTaxAndNiRate)} of your gross pay.`,
      pensionAndLoanParagraph: `Because ${label} sits below all 2026/27 undergraduate and Postgraduate student loan repayment thresholds (the lowest being Postgraduate at ${formatGBPWhole(cfg.studentLoans.postgrad.annualThreshold)} and Plan 5 at ${formatGBPWhole(cfg.studentLoans.plan5.annualThreshold)}), you will pay £0 toward student loans unless you earn overtime or bonuses above those limits. Contributing 5% into a salary sacrifice workplace pension (${formatGBP(salary * 0.05)}/year into your pot) reduces your cash take-home pay by only ${formatGBP(netCostOf5Pct)}/year because you save 20% Income Tax and 8% NI upfront.`,
      scotlandParagraph: `Living in Scotland on ${label} produces a slightly lower Income Tax bill (${formatGBP(scot.incomeTax)} versus ${formatGBP(ruk.incomeTax)} in the rest of the UK) thanks to the 19% Starter rate covering earnings from £12,571 to £16,537. That puts monthly Scottish take-home pay at ${formatGBP(scot.periods.takeHome.monthly)}, compared with ${formatGBP(ruk.periods.takeHome.monthly)} in England, Wales and Northern Ireland.`,
    };
  }

  if (salary <= 50000) {
    const triggeredPlans: string[] = [];
    if (salary > cfg.studentLoans.plan5.annualThreshold) triggeredPlans.push('Plan 5 (£25,000)');
    if (salary > cfg.studentLoans.plan1.annualThreshold) triggeredPlans.push('Plan 1 (£26,900)');
    if (salary > cfg.studentLoans.plan2.annualThreshold) triggeredPlans.push('Plan 2 (£29,385)');
    if (salary > cfg.studentLoans.plan4.annualThreshold) triggeredPlans.push('Plan 4 Scotland (£33,795)');

    const plan2Cost = calcTakeHome({
      grossPay: salary,
      studentLoanPlan: 'plan2',
    }).studentLoan;

    return {
      bandSummary:
        salary === 50000
          ? 'At the edge of the £50,270 higher-rate tax threshold'
          : 'Core 20% basic-rate UK taxpayer',
      taxDetailParagraph: `At ${label} a year in 2026/27, every pound above your ${formatGBPWhole(cfg.personalAllowance.standard)} Personal Allowance is taxed at the 20% basic rate in England, Wales and Northern Ireland, and charged 8% Class 1 National Insurance. Your combined tax bill is ${formatGBP(ruk.incomeTax + ruk.nationalInsurance)} a year (${formatGBP(ruk.incomeTax)} Income Tax plus ${formatGBP(ruk.nationalInsurance)} National Insurance), leaving ${formatGBP(ruk.periods.takeHome.monthly)} per month in net pay and an effective tax-and-NI rate of ${formatPercent(ruk.effectiveTaxAndNiRate)}.`,
      pensionAndLoanParagraph: `At this income level, repayments apply on ${triggeredPlans.length > 0 ? triggeredPlans.join(', ') : 'Postgraduate loans (£21,000 threshold)'}—for instance, a Plan 2 borrower pays ${formatGBP(plan2Cost)} a year (${formatGBP(plan2Cost / 12)}/month). Adding a 5% salary sacrifice pension (${formatGBP(salary * 0.05)} into retirement savings) costs only ${formatGBP(netCostOf5Pct)} in lost take-home pay (${formatGBP(netCostOf5Pct / 12)}/month) after 20% Income Tax and 8% NI relief (saving ${formatGBP(salary * 0.05 - netCostOf5Pct)} in tax and NI, and ${formatGBP(Math.max(0, pensionSavings))} relative to untaxed cash).`,
      scotlandParagraph: `Scottish residents earning ${label} cross through the 19% Starter, 20% Basic, 21% Intermediate (${formatGBPWhole(29527)}–£43,662)${salary > 43662 ? ' and into the 42% Scottish Higher rate above £43,662' : ''}. That gives a Scottish annual Income Tax bill of ${formatGBP(scot.incomeTax)} and monthly take-home pay of ${formatGBP(scot.periods.takeHome.monthly)}, which is ${formatGBP(Math.abs(ruk.periods.takeHome.monthly - scot.periods.takeHome.monthly))} ${scot.takeHomePay < ruk.takeHomePay ? 'less' : 'more'} per month than the rest of the UK.`,
    };
  }

  if (salary <= 100000) {
    return {
      bandSummary:
        salary === 100000
          ? 'Maximum salary before the £100,000 Personal Allowance taper starts'
          : 'Higher-rate taxpayer (40% Income Tax, 2% NI above £50,270)',
      taxDetailParagraph: `Earning ${label} puts you into the 40% higher-rate Income Tax bracket in England, Wales and Northern Ireland on everything above £50,270. However, Employee Class 1 National Insurance drops from 8% to 2% above the £50,270 Upper Earnings Limit, making your marginal deduction rate 42% (excluding student loans). Out of ${label}, you pay ${formatGBP(ruk.incomeTax)} Income Tax and ${formatGBP(ruk.nationalInsurance)} National Insurance, keeping ${formatGBP(ruk.periods.takeHome.monthly)} every month.`,
      pensionAndLoanParagraph: `Pension contributions are especially tax-efficient at ${label} because every £1 you sacrifice from your higher-rate slice saves 40% Income Tax plus 2% Employee NI (42% immediate relief, or 51% if repaying an undergraduate student loan). A 5% salary sacrifice pension puts ${formatGBP(salary * 0.05)}/year into your pension pot while reducing your net pay by just ${formatGBP(netCostOf5Pct)}/year (${formatGBP(netCostOf5Pct / 12)}/month).`,
      scotlandParagraph: `In Scotland, the 42% Higher rate applies from £43,663 to £75,000 and the 45% Advanced rate takes over above £75,000. On ${label}, a Scottish taxpayer pays ${formatGBP(scot.incomeTax)} Income Tax (${formatGBP(scot.incomeTax - ruk.incomeTax)} more per year than in England), taking home ${formatGBP(scot.periods.takeHome.monthly)} per month.`,
    };
  }

  if (salary <= 125000) {
    const excessOver100k = salary - 100000;
    return {
      bandSummary: 'Inside the 60% Personal Allowance taper zone (£100k–£125,140)',
      taxDetailParagraph: `A ${label} salary falls directly inside HMRC's £100,000–£125,140 Personal Allowance taper zone. For every £2 your adjusted net income exceeds £100,000, you lose £1 of tax-free Personal Allowance—reducing your allowance from £12,570 down to ${formatGBP(ruk.personalAllowance)}. Because each lost £1 of allowance exposes an extra £1 to 40% Income Tax, your effective marginal Income Tax rate between £100,000 and ${label} is 60% (62% including 2% NI), resulting in ${formatGBP(ruk.incomeTax)} annual Income Tax and ${formatGBP(ruk.periods.takeHome.monthly)} monthly take-home pay.`,
      pensionAndLoanParagraph: `If you contribute ${formatGBPWhole(excessOver100k)} into a workplace pension (via salary sacrifice, net pay or relief at source), your Adjusted Net Income drops back to £100,000 and restores your full £12,570 Personal Allowance. That means sacrificing ${formatGBPWhole(excessOver100k)} only reduces your annual take-home pay by roughly ${formatGBPWhole(Math.round(excessOver100k * 0.38))}, effectively generating a 62% combined tax-and-NI saving.`,
      scotlandParagraph: `The £100,000 Personal Allowance taper is UK-wide, so Scottish earners on ${label} face the same loss of allowance—pushing the effective Scottish marginal Income Tax rate inside this band to 67.5% (69.5% with 2% NI) due to Scotland's 45% Advanced rate. Monthly Scottish take-home pay stands at ${formatGBP(scot.periods.takeHome.monthly)} compared with ${formatGBP(ruk.periods.takeHome.monthly)} in the rest of the UK.`,
    };
  }

  return {
    bandSummary: 'Additional-rate taxpayer (£0 Personal Allowance, 45% top tax band)',
    taxDetailParagraph: `At ${label}, your Personal Allowance is £0 because your income exceeds the £125,140 taper cut-off. Every pound of your earnings is taxable in 2026/27: £37,700 at 20%, £87,440 at 40%, and the remaining ${formatGBPWhole(salary - 125140)} at the 45% additional rate in England, Wales and Northern Ireland. Total Income Tax comes to ${formatGBP(ruk.incomeTax)} alongside ${formatGBP(ruk.nationalInsurance)} National Insurance, giving ${formatGBP(ruk.periods.takeHome.monthly)} net per month.`,
    pensionAndLoanParagraph: `If you contribute enough into a pension (within your £60,000 annual allowance) to bring Adjusted Net Income below £125,140, you unlock 45% additional-rate relief first and then 60% marginal relief once inside the £100,000–£125,140 taper window. A 5% salary sacrifice pension (${formatGBP(salary * 0.05)}/year into your pot) lowers your cash pay by ${formatGBP(netCostOf5Pct)}/year after 45% Income Tax and 2% NI relief.`,
    scotlandParagraph: `In Scotland, earnings above £125,140 attract the 48% Top rate rather than 45%. That lifts Scottish annual Income Tax on ${label} to ${formatGBP(scot.incomeTax)}—leaving ${formatGBP(scot.periods.takeHome.monthly)} take-home pay per month compared with ${formatGBP(ruk.periods.takeHome.monthly)} in England, Wales and Northern Ireland.`,
  };
}

export default async function SalaryBreakdownPage({
  params,
}: {
  params: Promise<{ salary: string }>;
}) {
  const { salary: rawSalary } = await params;
  const salary = parseSalaryParam(rawSalary);
  if (salary === null) notFound();

  const label = formatSalarySlugLabel(salary);
  const ruk = calcTakeHome({ grossPay: salary, region: 'rUK' });
  const scot = calcTakeHome({ grossPay: salary, region: 'scotland' });
  const with5PctPension = calcTakeHome({
    grossPay: salary,
    region: 'rUK',
    pension: { type: 'salary-sacrifice', mode: 'percent', value: 5 },
  });

  const commentary = buildSalaryBandCommentary(salary);
  const canonicalPath = `/take-home-pay-calculator/${salary}/` as const;
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);

  const nearbySalaries = [salary - 10000, salary - 5000, salary, salary + 5000, salary + 10000].filter(
    (s) => PROGRAMMATIC_SALARIES.includes(s),
  );

  const webAppSchema = buildWebApplicationJsonLd({
    name: `${label} Take Home Pay Calculator UK 2026/27`,
    url: canonicalUrl,
    description: buildSalaryPageMetaDescription(salary, ruk.periods.takeHome.monthly),
  });
  const breadcrumbSchema = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Take Home Pay Calculator UK', path: '/take-home-pay-calculator/' },
    { name: `${label} After Tax`, path: canonicalPath },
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
            <Link href="/take-home-pay-calculator/" className="hover:text-[#005EB8] hover:underline">
              Take Home Pay Calculator UK
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-[#172033]" aria-current="page">
            {label} After Tax
          </li>
        </ol>
      </nav>

      <header className="mb-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8">
        <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
          2026/27 UK Tax Year · Tax code 1257L
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {label} After Tax — UK Take Home Pay (2026/27)
        </h1>
        <p className="mt-2 text-sm text-[#475569]">{commentary.bandSummary}</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/60 p-4">
            <p className="text-xs font-medium text-[#006B4E]">Monthly take-home</p>
            <p className="mt-1 text-2xl font-bold text-[#006B4E] tabular-nums">
              {formatGBP(ruk.periods.takeHome.monthly)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Annual take-home</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatGBP(ruk.takeHomePay)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">Income Tax / yr</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatGBP(ruk.incomeTax)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#475569]">National Insurance / yr</p>
            <p className="mt-1 text-2xl font-bold text-[#172033] tabular-nums">
              {formatGBP(ruk.nationalInsurance)}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/take-home-pay-calculator/?salary=${salary}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            Customise {label} with your pension, tax code &amp; student loan
          </Link>
        </div>
      </header>

      <div className="space-y-8">
        {/* Detailed Breakdown Table */}
        <section
          aria-labelledby="breakdown-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="breakdown-heading" className="text-2xl font-bold text-[#172033]">
            {label} pay after tax breakdown (England, Wales &amp; NI vs Scotland)
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Line item</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Yearly (Eng/Wales/NI)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Monthly (Eng/Wales/NI)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Weekly (Eng/Wales/NI)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Monthly (Scotland)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                <tr>
                  <td className="px-4 py-3 font-medium text-[#172033]">Gross salary</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.totalGrossPay)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.periods.gross.monthly)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.periods.gross.weekly)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(scot.periods.gross.monthly)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-[#475569]">Personal Allowance</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.personalAllowance)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.personalAllowance / 12)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.personalAllowance / 52)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(scot.personalAllowance / 12)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-[#475569]">Income Tax</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.incomeTax)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.periods.incomeTax.monthly)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.periods.incomeTax.weekly)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(scot.periods.incomeTax.monthly)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-[#475569]">National Insurance</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.nationalInsurance)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.periods.nationalInsurance.monthly)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(ruk.periods.nationalInsurance.weekly)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(scot.periods.nationalInsurance.monthly)}</td>
                </tr>
                <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                  <td className="px-4 py-3">Take home pay</td>
                  <td className="px-4 py-3 text-right text-[#006B4E]">{formatGBP(ruk.takeHomePay)}</td>
                  <td className="px-4 py-3 text-right text-[#006B4E]">{formatGBP(ruk.periods.takeHome.monthly)}</td>
                  <td className="px-4 py-3 text-right text-[#006B4E]">{formatGBP(ruk.periods.takeHome.weekly)}</td>
                  <td className="px-4 py-3 text-right text-[#172033]">{formatGBP(scot.periods.takeHome.monthly)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-[#475569]">Take home with 5% salary sacrifice pension</td>
                  <td className="px-4 py-3 text-right">{formatGBP(with5PctPension.takeHomePay)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(with5PctPension.periods.takeHome.monthly)}</td>
                  <td className="px-4 py-3 text-right">{formatGBP(with5PctPension.periods.takeHome.weekly)}</td>
                  <td className="px-4 py-3 text-right">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Unique Band-Specific Editorial Guide (> 300 words) */}
        <section
          aria-labelledby="guide-heading"
          className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="guide-heading" className="text-2xl font-bold text-[#172033]">
            Understanding your {label} salary in 2026/27
          </h2>
          <p className="text-sm leading-relaxed text-[#475569]">{commentary.taxDetailParagraph}</p>
          <p className="text-sm leading-relaxed text-[#475569]">{commentary.pensionAndLoanParagraph}</p>
          <p className="text-sm leading-relaxed text-[#475569]">{commentary.scotlandParagraph}</p>
        </section>

        {/* Neighbouring Salaries Comparison */}
        <section
          aria-labelledby="nearby-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2 id="nearby-heading" className="text-2xl font-bold text-[#172033]">
            Compare nearby UK salaries
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5">Salary</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Annual take-home</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Monthly take-home</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Effective tax &amp; NI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {nearbySalaries.map((s) => {
                  const row = calcTakeHome({ grossPay: s, region: 'rUK' });
                  const isCurrent = s === salary;
                  return (
                    <tr key={s} className={isCurrent ? 'bg-[#ECFDF5]/50 font-semibold' : ''}>
                      <td className="px-4 py-2.5">
                        {isCurrent ? (
                          <span className="text-[#172033]">{formatGBPWhole(s)} (selected)</span>
                        ) : (
                          <Link
                            href={`/take-home-pay-calculator/${s}/`}
                            className="font-semibold text-[#005EB8] hover:underline"
                          >
                            {formatGBPWhole(s)} after tax
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatGBP(row.takeHomePay)}</td>
                      <td className="px-4 py-2.5 text-right text-[#006B4E]">
                        {formatGBP(row.periods.takeHome.monthly)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatPercent(row.effectiveTaxAndNiRate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-[#475569]">
            <Link href="/take-home-pay-calculator/" className="font-semibold text-[#005EB8] hover:underline">
              ← Return to full Take Home Pay Calculator UK
            </Link>
          </p>
        </section>

        <footer className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 text-xs text-[#475569]">
          This calculator gives an estimate only and is not financial advice.
        </footer>
      </div>
    </main>
  );
}
