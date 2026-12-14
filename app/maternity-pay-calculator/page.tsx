import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { MaternityPayCalculator } from '@/components/calculators/MaternityPayCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateStatutoryMaternityPay,
  type SmpResult,
} from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';

const spec = KEYWORD_MAP['maternity-pay'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-computed 2026/27 SMP worked examples for SSR content, tables, and fallback rendering
const WORKED_GOVUK_500 = calculateStatutoryMaternityPay({
  averageWeeklyEarningsPence: 500_00,
  weeksOfMaternityLeave: 39,
  totalLeaveWeeks: 52,
  continuousService26WeeksByQualifyingWeek: true,
});

const WORKED_STANDARD_550 = calculateStatutoryMaternityPay({
  averageWeeklyEarningsPence: 550_00,
  weeksOfMaternityLeave: 39,
  totalLeaveWeeks: 52,
  continuousService26WeeksByQualifyingWeek: true,
});

const WORKED_LOW_180 = calculateStatutoryMaternityPay({
  averageWeeklyEarningsPence: 180_00,
  weeksOfMaternityLeave: 39,
  totalLeaveWeeks: 52,
  continuousService26WeeksByQualifyingWeek: true,
});

const WORKED_EXACT_LEL = calculateStatutoryMaternityPay({
  averageWeeklyEarningsPence: 129_00,
  weeksOfMaternityLeave: 39,
  totalLeaveWeeks: 52,
  continuousService26WeeksByQualifyingWeek: true,
});

const WORKED_BELOW_LEL = calculateStatutoryMaternityPay({
  averageWeeklyEarningsPence: 110_00,
  weeksOfMaternityLeave: 39,
  totalLeaveWeeks: 52,
  continuousService26WeeksByQualifyingWeek: true,
});

// Strictly uses ONLY the 2 supplied question keywords in the FAQ section
const SMP_FAQS: FaqItem[] = [
  {
    question: 'How to calculate maternity pay?',
    answer:
      'First calculate your Average Weekly Earnings (AWE) by taking your gross pay in the 8 weeks before the end of your Qualifying Week (15th week before your baby is due) and dividing by 8. Provided you earn at least £129.00 per week and have 26 weeks of continuous service, pay equals 90% of AWE for the first 6 weeks, followed by the lower of £194.32 per week or 90% of AWE for up to 33 weeks.',
  },
  {
    question: 'How is maternity pay calculated?',
    answer:
      'UK Statutory Maternity Pay (SMP) for 2026/27 is calculated across two phases over a maximum of 39 paid weeks: Weeks 1–6 pay 90% of your average weekly earnings before tax (uncapped), and Weeks 7–39 pay £194.32 per week or 90% of your earnings if lower. The remaining 13 weeks of a full 52-week maternity leave period are unpaid unless your employer offers enhanced Occupational Maternity Pay.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Employment Calculators', url: '/employment-calculators/' as const },
  { name: 'Maternity Pay Calculator', url: '/maternity-pay-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    title: 'Take Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Estimate PAYE Income Tax and Class 1 National Insurance deductions on SMP.',
  },
  {
    title: 'Annual Leave Calculator',
    href: '/annual-leave-calculator/' as const,
    summary: 'Calculate the 5.6 weeks statutory holiday you continue accruing during maternity leave.',
  },
  {
    title: 'Statutory Sick Pay Calculator',
    href: '/statutory-sick-pay-calculator/' as const,
    summary: 'Check 2026/27 Day-1 Statutory Sick Pay (£123.25/wk or 80% of AWE).',
  },
  {
    title: 'Part-Time Salary Calculator',
    href: '/part-time-salary-calculator/' as const,
    summary: 'Model pro-rata salary and net pay if returning part-time after maternity leave.',
  },
];

const OFFICIAL_SMP_SOURCES = [
  {
    label: 'GOV.UK: Statutory Maternity Pay and Leave overview',
    url: 'https://www.gov.uk/maternity-pay-leave/pay',
  },
  {
    label: 'GOV.UK: Manually calculate employee SMP payments',
    url: 'https://www.gov.uk/guidance/statutory-maternity-pay-manually-calculate-your-employees-payments',
  },
  {
    label: 'GOV.UK: Maternity Allowance (if ineligible for SMP)',
    url: 'https://www.gov.uk/maternity-allowance',
  },
  {
    label: 'GOV.UK: Recover statutory maternity pay from HMRC',
    url: 'https://www.gov.uk/recover-statutory-payments',
  },
  {
    label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
    url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  },
  {
    label: 'ACAS: Managing maternity leave and pay',
    url: 'https://www.acas.org.uk/your-maternity-leave-pay-and-other-rights',
  },
];

const UK_SMP_RULES_2026_27 = [
  {
    rule: 'Weeks 1–6 Statutory Rate (Higher Rate)',
    figure: '90% of AWE',
    detail: 'Uncapped 90% of Average Weekly Earnings (before tax) for the first 6 paid weeks',
  },
  {
    rule: 'Weeks 7–39 Statutory Rate (Standard Rate)',
    figure: '£194.32 / week',
    detail: 'Or 90% of AWE if lower (applies where AWE is between £129.00 and £215.90/week)',
  },
  {
    rule: 'Lower Earnings Limit (LEL) 2026/27',
    figure: '£129.00 / week',
    detail: 'Minimum AWE required during the 8-week relevant period to qualify for SMP',
  },
  {
    rule: 'Continuous Service Requirement',
    figure: '26+ weeks',
    detail: 'Continuous employment with the same employer into the 15th week before baby is due',
  },
  {
    rule: 'Paid SMP Duration vs Statutory Leave',
    figure: '39 paid / 52 leave',
    detail: '26 weeks Ordinary + 26 weeks Additional Leave; final 13 weeks are unpaid statutorily',
  },
  {
    rule: 'Keeping in Touch (KIT) Days',
    figure: 'Up to 10 days',
    detail: 'Optional agreed work days during maternity leave without losing SMP entitlement',
  },
  {
    rule: 'PAYE Tax & National Insurance',
    figure: 'Taxable earnings',
    detail: 'Paid through payroll with PAYE Income Tax, Class 1 NI, pension, and student loan deductions',
  },
];

function DefaultSmpFallback({ result }: { result: SmpResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 UK Statutory Maternity Pay illustration (£550/wk AWE, 39 paid weeks)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Total Gross SMP</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.totalGrossSmpPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Weeks 1–6 (90% AWE)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.firstSixWeeksWeeklyPence)}/wk
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Weeks 7–39 Rate</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.remainingWeeksWeeklyPence)}/wk
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function MaternityPayCalculatorPage() {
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
          buildFaqSchema(SMP_FAQS),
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

      {/* Header, H1 & >300 Words Pre-Calculator UK SMP Guidance */}
      <header className="mb-4 sm:mb-6">
        <div>
          <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
            Last reviewed: 6 April 2026 · UK Tax Year 2026/27 (Statutory Maternity Pay &amp; Leave)
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
            {spec.h1}
          </h1>
          <CollapsibleIntro className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
            <p>
              Use our free <strong className="font-semibold text-[#172033]">maternity pay calculator</strong>{' '}
              to estimate your 2026/27 UK Statutory Maternity Pay (SMP) eligibility, weekly rates, and
              full 39-week gross entitlement before tax. Built as a dedicated{' '}
              <strong className="font-semibold text-[#172033]">statutory maternity pay calculator</strong>{' '}
              for UK employees and agency workers, it models the two statutory pay phases—90% of
              Average Weekly Earnings (AWE) for weeks 1 to 6, followed by the lower of £194.32 per
              week or 90% of AWE for weeks 7 to 39—alongside the 2026/27 £129.00/week Lower Earnings
              Limit.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  How to use this maternity pay calculator UK tool
                </p>
                <p className="mt-1.5">
                  Choose whether to enter your Average Weekly Earnings directly, your 8-week gross pay
                  total before the Qualifying Week, your monthly salary, or your annual salary so our{' '}
                  <strong className="font-medium text-[#172033]">maternity pay calculator uk</strong>{' '}
                  engine computes your exact weekly figure. Then select your employment status, choose
                  how many paid SMP weeks (up to 39) and total maternity leave weeks (up to 52) you plan
                  to take, and confirm the 26-week service check to{' '}
                  <strong className="font-medium text-[#172033]">calculate maternity pay</strong>{' '}
                  accurately to the penny.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  Qualifying Week dates, 52-week leave &amp; Maternity Allowance
                </p>
                <p className="mt-1.5">
                  This <strong className="font-medium text-[#172033]">calculator for maternity pay</strong>{' '}
                  also includes an optional baby due-date input that automatically works out your
                  Expected Week of Childbirth, your Qualifying Week (the 15th week before your due
                  week), the 26-week continuous employment start deadline, and your earliest SMP start
                  date (11 weeks before birth). If your earnings fall below £129/week or you are
                  self-employed, the tool directs you toward Maternity Allowance, and you can read more
                  in our{' '}
                  <Link
                    href="/blog/uk-holiday-entitlement-and-ssp-rules-2026-27/"
                    className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
                  >
                    2026/27 UK Statutory Pay &amp; Leave Guide
                  </Link>
                  .
                </p>
              </div>
            </div>
          </CollapsibleIntro>
        </div>
      </header>

      {/* Interactive Maternity Pay Calculator Above the Fold */}
      <section aria-label="Statutory maternity pay calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default 2026/27 SMP illustration (£550/wk
              AWE, 39 paid weeks, 26+ weeks service):
            </p>
            <p className="mt-1 text-[#475569]">
              Weeks 1–6 (90% AWE): {formatPenceAsGbp(WORKED_STANDARD_550.firstSixWeeksWeeklyPence)}
              /wk · Weeks 7–39: {formatPenceAsGbp(WORKED_STANDARD_550.remainingWeeksWeeklyPence)}
              /wk · Total gross SMP: {formatPenceAsGbp(WORKED_STANDARD_550.totalGrossSmpPence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultSmpFallback result={WORKED_STANDARD_550} />}>
          <MaternityPayCalculator />
        </Suspense>
      </section>

      {/* Overview Cards */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="smp-rates-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="smp-rates-heading" className="text-xl font-bold text-[#172033]">
            Weeks 1–6 vs Weeks 7–39: 2026/27 UK SMP Structure
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              For the 2026/27 tax year (6 April 2026 – 5 April 2027), our{' '}
              <strong className="text-[#172033]">statutory maternity pay calculator</strong> splits
              up to 39 paid weeks into two statutory phases. Weeks 1 to 6 pay{' '}
              <strong className="text-[#172033]">90% of Average Weekly Earnings (AWE)</strong> with
              no upper monetary cap.
            </p>
            <p>
              Weeks 7 to 39 (up to 33 weeks) pay <strong className="text-[#172033]">£194.32/week</strong>{' '}
              or <strong className="text-[#172033]">90% of AWE</strong>, whichever is lower. Every
              calculation uses exact integer pence and half-up rounding via Decimal.js. Note that
              statutory maternity leave can run up to 52 weeks (26 weeks Ordinary + 26 weeks
              Additional Leave), leaving weeks 40 to 52 unpaid under statutory rules.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="smp-eligibility-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="smp-eligibility-heading" className="text-xl font-bold text-[#172033]">
            Eligibility Rules, £129 LEL &amp; the Qualifying Week
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            To qualify for SMP from an employer, you must earn on average at least{' '}
            <strong className="text-[#172033]">£129.00 per week</strong> in 2026/27, work
            continuously for the same employer for at least 26 weeks continuing into the Qualifying
            Week (the 15th week before the Expected Week of Childbirth), give notice (normally at
            least 28 days before SMP starts), and provide your MATB1 maternity certificate.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            8-week relevant period, multiple jobs &amp; Maternity Allowance
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            AWE is averaged over the 8 weeks leading up to the last payday before the end of your
            Qualifying Week, including overtime, bonuses, and commission paid in that window. If you
            have two separate employers, you may qualify for SMP from each job independently.
            Self-employed workers or employees missing the £129 LEL or 26-week service test should
            check GOV.UK Maternity Allowance (SMP1 form).
          </p>
        </section>
      </div>

      {/* Section: 2026/27 Verified UK SMP Rules Table */}
      <section aria-labelledby="smp-table-heading" className="mt-12">
        <h2 id="smp-table-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 Statutory Maternity Pay Rates, Thresholds &amp; Leave Rules
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Verified GOV.UK and ACAS Statutory Maternity Pay thresholds for 6 April 2026 – 5 April
          2027:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              2026/27 UK Statutory Maternity Pay (SMP) Rates &amp; Qualifying Thresholds
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  SMP Rule / Threshold
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right">
                  2026/27 Figure
                </th>
                <th scope="col" className="px-4 py-2.5">
                  How It Applies
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {UK_SMP_RULES_2026_27.map((row) => (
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

      {/* Section: KIT Days, Contractual OMP, PAYE Tax & Employer HMRC Recovery */}
      <section aria-labelledby="smp-practical-heading" className="mt-12">
        <h2 id="smp-practical-heading" className="text-2xl font-bold text-[#172033]">
          Occupational Maternity Pay, KIT Days, PAYE Deductions &amp; Employer Recovery
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Occupational Maternity Pay (OMP) &amp; Keeping in Touch (KIT) Days
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Many employers provide contractual Occupational Maternity Pay (OMP) that tops up
              statutory SMP—for example paying 100% of salary for several weeks or half pay for a
              follow-on period. Statutory SMP is normally included inside OMP rather than paid
              twice, and enhanced occupational pay often carries return-to-work clawback rules. You
              can also work up to 10 mutually agreed Keeping in Touch (KIT) days during maternity
              leave without ending your leave or forfeiting SMP.
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#172033]">
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Phase 1 (Weeks 1–6) = 90% × AWE × min(6, Paid Weeks)
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Phase 2 (Weeks 7–39) = min(£194.32, 90% × AWE) × Remaining Paid Weeks
              </li>
            </ul>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              PAYE Tax, Holiday Accrual &amp; Employer HMRC Recovery
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              SMP counts as normal taxable earnings through payroll, so PAYE Income Tax, Class 1
              Employee National Insurance, pension deductions, and student loan repayments apply if
              weekly pay exceeds HMRC thresholds—especially during the higher 90% phase. Meanwhile,
              all 5.6 weeks of statutory annual leave continue to accrue throughout your 52-week
              maternity leave. Employers fund SMP via payroll and reclaim statutory payments from
              HMRC through PAYE under standard or Small Employers’ Relief rules (see GOV.UK employer
              recovery guidance below).
            </p>
          </div>
        </div>
      </section>

      {/* Section: Engine-Computed Worked Examples */}
      <section aria-labelledby="smp-examples-heading" className="mt-12">
        <h2 id="smp-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Worked Maternity Pay Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Live outputs generated directly by our 2026/27 UK Statutory Maternity Pay engine across 39
          paid weeks:
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Standard Example (£500/wk)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              £500/wk AWE (£26k/yr), 26+ weeks service, full 39 paid weeks
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weeks 1–6 (90% = £450/wk)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_GOVUK_500.firstSixWeeksTotalPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weeks 7–39 (£194.32/wk)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_GOVUK_500.remainingWeeksTotalPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total gross SMP</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_GOVUK_500.totalGrossSmpPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Higher Earner (£550/wk)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              £550/wk AWE (£28.6k/yr), 90% AWE = £495/wk for first 6 weeks
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weeks 1–6 (£495/wk)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_STANDARD_550.firstSixWeeksTotalPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weeks 7–39 (£194.32/wk)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_STANDARD_550.remainingWeeksTotalPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total gross SMP</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_STANDARD_550.totalGrossSmpPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Lower Earner (£180/wk)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              90% of £180 = £162/wk (below £194.32), so 90% applies across all 39 weeks
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weeks 1–6 (£162/wk)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_LOW_180.firstSixWeeksTotalPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weeks 7–39 (£162/wk)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_LOW_180.remainingWeeksTotalPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total gross SMP</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_LOW_180.totalGrossSmpPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Exact LEL Boundary (£129/wk)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              Minimum qualifying earnings for 2026/27 SMP: 90% = £116.10/wk
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">LEL status (£129/wk)</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">Eligible</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weekly rate (all 39 wks)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_EXACT_LEL.firstSixWeeksWeeklyPence)}/wk
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total gross SMP</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_EXACT_LEL.totalGrossSmpPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Below LEL (£110/wk AWE)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              Earnings below £129.00/wk do not qualify for employer SMP
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">SMP eligibility</dt>
                <dd className="font-mono font-semibold text-[#92400E]">Not eligible</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Alternative route</dt>
                <dd className="font-semibold text-[#172033]">Maternity Allowance</dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Employer SMP payable</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_BELOW_LEL.totalGrossSmpPence)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* FAQs (Strictly 2 supplied question keywords; single FAQPage schema emitted in top JsonLd) */}
      <div className="mt-12">
        <FaqSection
          title="Frequently Asked Maternity Pay Questions (2026/27)"
          faqs={SMP_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Related Calculators */}
      <RelatedCalculatorsSection items={RELATED_TOOLS} columns={2} className="mt-12" />

      {/* Official GOV.UK & ACAS Sources + Prominent Non-Advice Disclaimer */}
      <section
        aria-labelledby="smp-sources-heading"
        className="mt-12 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 sm:p-6"
      >
        <h2 id="smp-sources-heading" className="text-lg font-bold text-[#172033]">
          Official GOV.UK &amp; ACAS Sources (2026/27)
        </h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {OFFICIAL_SMP_SOURCES.map((source) => (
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
            Informational estimate only — not legal, payroll, or tax advice:
          </strong>{' '}
          All Statutory Maternity Pay calculations on this page reflect the verified UK 2026/27
          thresholds (90% of AWE for weeks 1–6, lower of £194.32/week or 90% of AWE for weeks 7–39,
          and £129.00/week Lower Earnings Limit). Check your written employment contract for
          Occupational Maternity Pay rules and consult GOV.UK or ACAS for complex variable pay,
          multiple jobs, or Shared Parental Leave queries.
        </p>
      </section>
    </main>
  );
}
