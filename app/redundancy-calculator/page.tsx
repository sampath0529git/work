import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { RedundancyCalculator } from '@/components/calculators/RedundancyCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateStatutoryRedundancy,
  type RedundancyResult,
} from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';

const spec = KEYWORD_MAP['redundancy'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-verified 2026/27 Redundancy worked examples for SSR rendering and scenario cards
const WORKED_44_8YRS = calculateStatutoryRedundancy({
  ageAtDismissal: 44,
  completeYearsOfService: 8,
  grossWeeklyPayPence: 680_00,
  jurisdiction: 'gb',
});

const WORKED_45_12YRS_CAPPED = calculateStatutoryRedundancy({
  ageAtDismissal: 45,
  completeYearsOfService: 12,
  grossWeeklyPayPence: 800_00,
  jurisdiction: 'gb',
});

const WORKED_MAX_GB_20YRS = calculateStatutoryRedundancy({
  ageAtDismissal: 62,
  completeYearsOfService: 25,
  grossWeeklyPayPence: 950_00,
  jurisdiction: 'gb',
});

const WORKED_UNDER22_4YRS = calculateStatutoryRedundancy({
  ageAtDismissal: 21,
  completeYearsOfService: 4,
  grossWeeklyPayPence: 400_00,
  jurisdiction: 'gb',
});

const WORKED_UNDER_2YRS = calculateStatutoryRedundancy({
  ageAtDismissal: 32,
  completeYearsOfService: 1,
  grossWeeklyPayPence: 550_00,
  jurisdiction: 'gb',
});

const WORKED_NI_45_12YRS = calculateStatutoryRedundancy({
  ageAtDismissal: 45,
  completeYearsOfService: 12,
  grossWeeklyPayPence: 820_00,
  jurisdiction: 'ni',
});

// Strictly uses ONLY the 4 supplied question keywords
const REDUNDANCY_FAQS: FaqItem[] = [
  {
    question: 'How much is a redundancy payment?',
    answer:
      'In 2026/27, statutory redundancy pay is based on your age, complete years of continuous service (capped at 20 years), and 12-week average gross weekly pay capped at £751 in Great Britain (£22,530 maximum payout) or £783 in Northern Ireland (£23,490 maximum payout). Genuine redundancy compensation is tax-free up to HMRC’s £30,000 limit.',
  },
  {
    question: 'How much redundancy will I get?',
    answer: `Once you have at least 2 complete years’ service, you earn 0.5 week’s capped pay per full year under age 22, 1 week’s pay per year aged 22–40, and 1.5 weeks’ pay per year aged 41+. For example, at age 45 with 12 years’ service on £800/week in GB (capped at £751), your statutory entitlement is ${formatPenceAsGbp(WORKED_45_12YRS_CAPPED.statutoryRedundancyPayPence)} tax-free.`,
  },
  {
    question: 'How does redundancy pay work?',
    answer:
      'Employers must pay statutory redundancy if your role ceases to exist and you have 2 or more complete years of continuous service as an employee. Some employers also offer enhanced contractual or voluntary redundancy packages above the statutory minimum, while notice pay (PILON) and accrued unused holiday pay are paid and taxed separately under PAYE.',
  },
  {
    question: 'How is redundancy calculated?',
    answer:
      'First take your average gross weekly pay over the 12 complete weeks preceding notice and apply the 2026/27 statutory cap (£751/week in GB or £783/week in NI). Then work backwards through up to 20 complete years of continuous service from your redundancy age, multiplying each year by 0.5 (under 22), 1.0 (22–40), or 1.5 (41+).',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Employment & Statutory Calculators', url: '/employment-calculators/' as const },
  { name: 'Redundancy Calculator', url: '/redundancy-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Estimate PAYE Income Tax and NI on taxable notice pay (PILON) or excess payouts over £30,000.',
  },
  {
    name: 'Annual Leave Calculator',
    href: '/annual-leave-calculator/' as const,
    summary: 'Work out pro-rata statutory holiday days owed in your final pay when leaving part-way through the year.',
  },
  {
    name: 'Maternity Pay Calculator',
    href: '/maternity-pay-calculator/' as const,
    summary: 'Check 2026/27 Statutory Maternity Pay rules if redundancy occurs during pregnancy or maternity leave.',
  },
  {
    name: 'National Insurance Calculator',
    href: '/national-insurance-calculator/' as const,
    summary: 'Verify 2026/27 Class 1 NI thresholds on taxable notice and holiday termination payments.',
  },
];

const OFFICIAL_REDUNDANCY_SOURCES = [
  {
    label: 'GOV.UK: Calculate your statutory redundancy pay',
    url: 'https://www.gov.uk/calculate-your-redundancy-pay',
  },
  {
    label: 'GOV.UK: Redundancy pay & your rights',
    url: 'https://www.gov.uk/redundancy-your-rights/redundancy-pay',
  },
  {
    label: 'GOV.UK: Statutory redundancy notice periods',
    url: 'https://www.gov.uk/redundancy-your-rights/notice-periods',
  },
  {
    label: 'GOV.UK: Tax and National Insurance on termination payments',
    url: 'https://www.gov.uk/termination-payments-and-tax-when-you-leave-a-job',
  },
  {
    label: 'ACAS: Redundancy rights, consultation & suitable alternative work',
    url: 'https://www.acas.org.uk/redundancy-rights',
  },
];

const STATUTORY_LIMITS_ROWS = [
  {
    rule: 'Weekly Pay Cap (Great Britain)',
    value2026: '£751 / week',
    scope: 'England, Wales & Scotland (effective 6 April 2026 – 5 April 2027)',
  },
  {
    rule: 'Weekly Pay Cap (Northern Ireland)',
    value2026: '£783 / week',
    scope: 'Northern Ireland statutory limit for 2026/27',
  },
  {
    rule: 'Maximum Statutory Payout',
    value2026: '£22,530 (GB) / £23,490 (NI)',
    scope: '30 weeks’ capped pay (20 years service × 1.5x aged 41+)',
  },
  {
    rule: 'Age-Based Multipliers',
    value2026: '0.5x / 1.0x / 1.5x',
    scope: 'Under 22 (0.5 wk), Aged 22–40 (1.0 wk), Aged 41+ (1.5 wks)',
  },
  {
    rule: 'Service Limits',
    value2026: 'Min 2 yrs · Max 20 yrs',
    scope: '2 complete years to qualify; most recent 20 years counted backwards',
  },
  {
    rule: 'Tax-Free Termination Limit',
    value2026: '£30,000',
    scope: 'Combined statutory & genuine contractual redundancy exemption (PILON & holiday taxed)',
  },
];

function DefaultRedundancyFallback({ result }: { result: RedundancyResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 UK Statutory Redundancy example (Age 44, 8 complete years, £680/week, GB)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Capped weekly pay</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.cappedWeeklyPayPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Total multiplier</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {result.totalMultiplierWeeks} weeks
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Statutory notice</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {result.statutoryNoticeWeeks} weeks
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Statutory Redundancy Pay</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.statutoryRedundancyPayPence)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function RedundancyCalculatorPage() {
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
          buildFaqSchema(REDUNDANCY_FAQS),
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

      {/* Header, Single H1 & >=300-Word Pre-Calculator UK Guide */}
      <header className="mb-4 sm:mb-6">
        <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
          Last reviewed: 6 April 2026 · UK Tax Year 2026/27 (6 April 2026 – 5 April 2027)
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
          {spec.h1}
        </h1>
        <CollapsibleIntro className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
          <p>
            Use this free UK{' '}
            <strong className="font-semibold text-[#172033]">redundancy calculator</strong> to
            work out your statutory redundancy entitlement for the{' '}
            <strong className="font-semibold text-[#172033]">2026/27 tax year</strong> (6 April
            2026 to 5 April 2027). Simply enter your age at the redundancy date, your complete years
            of continuous service, and your average gross weekly pay over the 12 weeks before notice
            (or convert your 12-week total, monthly, or annual salary automatically) to get your{' '}
            <strong className="font-semibold text-[#172033]">estimated redundancy payment</strong>{' '}
            instantly.
          </p>
          <p>
            Built as an accurate{' '}
            <strong className="font-semibold text-[#172033]">redundancy pay calculator</strong> and{' '}
            <strong className="font-semibold text-[#172033]">redundancy calculator UK</strong>{' '}
            guide, every figure reflects verified 2026/27 statutory limits. In England, Wales, and
            Scotland (Great Britain), weekly pay is capped at{' '}
            <strong className="font-semibold text-[#172033]">£751 per week</strong> with a
            statutory maximum payout of{' '}
            <strong className="font-semibold text-[#172033]">£22,530</strong> across up to 20 years’
            service. In Northern Ireland, the 2026/27 weekly pay cap is{' '}
            <strong className="font-semibold text-[#172033]">£783 per week</strong> with a
            statutory maximum payout of{' '}
            <strong className="font-semibold text-[#172033]">£23,490</strong>.
          </p>
          <p>
            To <strong className="font-semibold text-[#172033]">calculate redundancy pay</strong>,
            you need at least 2 complete years of continuous employment as an employee (self-employed
            contractors do not qualify, though periods of statutory maternity, paternity, adoption,
            or sick leave and TUPE transfers count towards continuous service). Working backwards from
            your dismissal date, each qualifying year earns{' '}
            <strong className="font-semibold text-[#172033]">0.5 week’s pay</strong> under age 22,{' '}
            <strong className="font-semibold text-[#172033]">1.0 week’s pay</strong> aged 22 to 40,
            and <strong className="font-semibold text-[#172033]">1.5 weeks’ pay</strong> aged 41 or
            older, capped at 20 years (30 weeks’ total pay). If your hours or bonuses vary, include
            regular guaranteed overtime or fixed commission in your 12-week gross pay average before
            applying the statutory cap.
          </p>
          <p>
            You can also compare enhanced contractual redundancy offers against HMRC’s{' '}
            <strong className="font-semibold text-[#172033]">£30,000 tax-free exemption</strong>,
            view your minimum statutory notice entitlement (up to 12 weeks), and budget for taxable
            notice pay (PILON) or unused holiday using our{' '}
            <Link
              href="/take-home-pay-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              Take-Home Pay Calculator
            </Link>{' '}
            and{' '}
            <Link
              href="/annual-leave-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              Annual Leave Calculator
            </Link>
            .
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="Redundancy calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[500px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required for interactive calculations. Default 2026/27 Redundancy
              example (Age 44, 8 years service, £680/week, Great Britain):
            </p>
            <p className="mt-1 text-[#475569]">
              3 yrs aged 41+ (4.5 wks) + 5 yrs aged 22–40 (5 wks) ={' '}
              {WORKED_44_8YRS.totalMultiplierWeeks} weeks × £680.00 ={' '}
              {formatPenceAsGbp(WORKED_44_8YRS.statutoryRedundancyPayPence)} tax-free statutory
              redundancy pay (2026/27 GB weekly cap £751, max £22,530).
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultRedundancyFallback result={WORKED_44_8YRS} />}>
          <RedundancyCalculator />
        </Suspense>
      </section>

      {/* Section 1: How Is Redundancy Pay Calculated + Statutory Rules Table */}
      <section aria-labelledby="red-formula-heading" className="mt-12">
        <h2 id="red-formula-heading" className="text-2xl font-bold text-[#172033]">
          How Is Redundancy Pay Calculated? (2026/27 Limits &amp; Formula)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Every statutory redundancy calculation in the UK follows the formula:{' '}
          <strong className="text-[#172033]">
            Statutory Redundancy Pay = Capped Weekly Pay × Total Age-Band Multiplier Weeks
          </strong>
          . Below are the verified 2026/27 statutory caps, qualifying rules, and tax thresholds:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Official 2026/27 UK Statutory Redundancy Rates, Caps &amp; Qualifying Rules
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Rule / Threshold
                </th>
                <th scope="col" className="px-4 py-2.5">
                  2026/27 Limit
                </th>
                <th scope="col" className="px-4 py-2.5">
                  How It Applies
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {STATUTORY_LIMITS_ROWS.map((row) => (
                <tr key={row.rule}>
                  <td className="px-4 py-2.5 font-semibold">{row.rule}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-[#006B4E] sm:text-sm">
                    {row.value2026}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[#475569]">{row.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Age-Based Factors & Weekly Pay Cap */}
      <section className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Age-Based Factors &amp; Qualifying Service Rules
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            0.5x (Under 22), 1.0x (22–40), and 1.5x (41+) Multipliers
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Count backwards from your age on your redundancy dismissal date, complete year by
            complete year (up to 20 years maximum). Any full year worked while aged 41 or over
            earns <strong className="text-[#172033]">1.5 weeks’ pay</strong>; full years worked
            between ages 22 and 40 earn <strong className="text-[#172033]">1 week’s pay</strong>;
            and full years worked under age 22 earn{' '}
            <strong className="text-[#172033]">0.5 week’s pay</strong>.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#006B4E]">
            2-Year Eligibility, Absence Periods &amp; Maternity Leave
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            You must be an employee (not self-employed) with at least{' '}
            <strong className="text-[#172033]">2 complete years of continuous service</strong> from
            your start date to your final day of employment. Periods of statutory maternity,
            paternity, adoption, shared parental, and sick leave count towards continuous service.
            If redundancy occurs during maternity leave, statutory redundancy pay is separate from
            and does not replace Statutory Maternity Pay (SMP).
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Weekly Pay Cap (£751 GB / £783 NI) &amp; 12-Week Average
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            Calculating Your 12-Week Average Gross Weekly Pay
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Your statutory week’s pay is your{' '}
            <strong className="text-[#172033]">average gross weekly pay over the 12 complete weeks</strong>{' '}
            immediately before you received redundancy notice. Regular guaranteed overtime and fixed
            bonuses or commissions are included; weeks on reduced sick or maternity pay are normally
            skipped backwards to earlier normal-pay weeks.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#006B4E]">
            Great Britain (£751/Week) vs Northern Ireland (£783/Week) Caps
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Before multiplying by your age-band weeks, gross weekly pay is capped at{' '}
            <strong className="text-[#172033]">£751/week</strong> in England, Wales, and Scotland
            for 2026/27 (equivalent to £39,052/year), or{' '}
            <strong className="text-[#172033]">£783/week</strong> in Northern Ireland (£40,716/year).
            If you earn below the cap, your actual weekly pay is used in full.
          </p>
        </div>
      </section>

      {/* Section 3: Maximum Payout, Tax Rules & Contractual / Consultation Rights */}
      <section className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Maximum Payout (£22,530) &amp; Redundancy Tax Rules
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            The £30,000 Tax-Free Exemption vs Taxable Notice &amp; Holiday Pay
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Because statutory redundancy is capped at 20 years × 1.5 weeks × £751 ={' '}
            <strong className="text-[#172033]">£22,530</strong> in GB (or 30 × £783 ={' '}
            <strong className="text-[#172033]">£23,490</strong> in NI), statutory payouts always
            sit inside HMRC’s <strong className="text-[#172033]">£30,000 tax-free limit</strong>.
            If an enhanced employer or voluntary package pushes termination compensation above
            £30,000, the excess is subject to Income Tax (and Class 1A Employer NI). Notice pay
            (including Payment in Lieu of Notice — PILON) and accrued unused holiday pay are always
            taxed as normal earnings under PAYE and do not affect pension benefits accrued to date.
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Notice Periods, Enhanced Offers &amp; Consultation Rights
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            Contractual Redundancy, Notice Entitlement &amp; Consultation Timeframes
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            In addition to redundancy pay, statutory minimum notice is 1 week for 1 month to 2
            years’ service, then 1 week per complete year up to a{' '}
            <strong className="text-[#172033]">12-week maximum</strong> (check your contract for
            longer notice or enhanced voluntary redundancy terms). Employers must consult fairly
            and consider suitable alternative work: collective consultation must begin at least{' '}
            <strong className="text-[#172033]">30 days</strong> before dismissals for 20–99
            redundancies, or <strong className="text-[#172033]">45 days</strong> for 100+
            redundancies.
          </p>
        </div>
      </section>

      {/* Section 4: Engine-Computed Worked Examples */}
      <section aria-labelledby="red-examples-heading" className="mt-12">
        <h2 id="red-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Redundancy Worked Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Every payout below is computed directly by our 2026/27 statutory redundancy engine:
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 1 · Age 44, 8 yrs, £680/wk (Uncapped)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_44_8YRS.statutoryRedundancyPayPence)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              3 yrs @ 1.5x (4.5 wks) + 5 yrs @ 1.0x (5 wks) = {WORKED_44_8YRS.totalMultiplierWeeks}{' '}
              weeks × £680.00. Notice: {WORKED_44_8YRS.statutoryNoticeWeeks} weeks.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 2 · Age 45, 12 yrs, £800/wk (Capped £751)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_45_12YRS_CAPPED.statutoryRedundancyPayPence)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              4 yrs @ 1.5x (£4,506) + 8 yrs @ 1.0x (£6,008) ={' '}
              {WORKED_45_12YRS_CAPPED.totalMultiplierWeeks} weeks × £751 cap.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 3 · Age 62, 25 yrs, £950/wk (Max GB)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_MAX_GB_20YRS.statutoryRedundancyPayPence)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Service capped at 20 yrs (30 weeks × £751 GB cap). Tax-free statutory maximum payout.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 4 · Age 21, 4 yrs, £400/wk (Under 22)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_UNDER22_4YRS.statutoryRedundancyPayPence)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              4 yrs under 22 × 0.5x = {WORKED_UNDER22_4YRS.totalMultiplierWeeks} weeks × £400.00.
              Notice: {WORKED_UNDER22_4YRS.statutoryNoticeWeeks} weeks.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 5 · Age 32, 1 yr, £550/wk (Ineligible)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_UNDER_2YRS.statutoryRedundancyPayPence)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Under 2 complete years’ service = £0 statutory pay (still entitled to 1 week notice +
              accrued holiday).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">
              Example 6 · Northern Ireland (Age 45, 12 yrs, £820/wk)
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_NI_45_12YRS.statutoryRedundancyPayPence)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              {WORKED_NI_45_12YRS.totalMultiplierWeeks} weeks × £783 NI weekly cap (NI statutory
              maximum £23,490).
            </p>
          </div>
        </div>
      </section>

      {/* Section 5: FAQs (Strictly ONLY the 4 supplied question keywords) */}
      <div className="mt-12">
        <FaqSection
          title="Redundancy Calculator Frequently Asked Questions"
          subtitle="Direct 2026/27 answers covering statutory UK redundancy payments, caps, and calculations."
          faqs={REDUNDANCY_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Section 6: Related Calculators & Official GOV.UK / ACAS Sources */}
      <div className="mt-10 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <RelatedCalculatorsSection
          items={RELATED_TOOLS.map((tool) => ({
            href: tool.href,
            title: tool.name,
            summary: tool.summary,
          }))}
          heading="Related UK Employment & Pay Calculators"
          subtitle="Check tax on notice pay (PILON), accrued holiday days, and family leave pay:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="red-sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="red-sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government &amp; ACAS Sources (2026/27)
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            {OFFICIAL_REDUNDANCY_SOURCES.map((src) => (
              <li key={src.url}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-start gap-1.5 text-xs font-medium text-[#005EB8] underline-offset-4 hover:underline"
                >
                  <span>{src.label}</span>
                  <ExternalLink aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Prominent Estimate / Not Legal Advice Disclaimer */}
      <aside
        aria-label="Calculator estimate disclaimer"
        className="mt-8 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5"
      >
        <p>
          <strong className="text-[#172033]">
            Estimate Only — Not Legal, Tax, or Employment Advice:
          </strong>{' '}
          Outputs from this redundancy calculator reflect verified 2026/27 statutory limits (£751/wk
          and £22,530 max in Great Britain; £783/wk and £23,490 max in Northern Ireland; £30,000
          HMRC termination tax-free threshold). Actual entitlements depend on your employment
          contract, continuous service continuity, 12-week variable pay rules, and any voluntary or
          settlement agreement terms. Contact ACAS or an employment solicitor before accepting a
          redundancy settlement.
        </p>
      </aside>
    </main>
  );
}
