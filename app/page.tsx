import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calculator,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Landmark,
  MapPin,
  Percent,
  PiggyBank,
  Receipt,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  CALCULATORS,
  CATEGORIES,
  SITE_CONFIG,
  getCalculatorsByCategory,
} from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { HOMEPAGE_FAQS, HOMEPAGE_TRUST_PILLARS } from '@/data/categories';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { buildOrganizationSchema, buildWebSiteSchema } from '@/lib/seo/schema';
import { calculateEmployeePayroll } from '@/lib/calculations/payrollEngine';
import { calculateSelfEmployedTax } from '@/lib/calculations/selfEmployedEngine';
import { calculateVat } from '@/lib/calculations/vat';
import { calculateAnnualLeave } from '@/lib/calculations/annualLeave';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { formatPenceAsGbp, poundsToPence } from '@/lib/formatting/money';
import { JsonLd } from '@/components/seo/JsonLd';
import { HeroSearch } from '@/components/directory/HeroSearch';
import { FaqSection } from '@/components/shared/FaqSection';

const homeSpec = KEYWORD_MAP.home;

export const metadata: Metadata = buildPageMetadata({
  title: homeSpec.seoTitle,
  description: homeSpec.metaDescription,
  canonicalPath: '/',
});

export default function HomePage() {
  const taxConfig = getTaxYearConfig('2026-27');

  // Compute live 2026/27 preview figures using the shared calculation engines
  const rukExample = calculateEmployeePayroll({
    taxYearId: '2026-27',
    annualGrossSalaryPence: poundsToPence(40000),
    region: 'rUK',
    taxCode: '1257L',
  });
  const scotlandExample = calculateEmployeePayroll({
    taxYearId: '2026-27',
    annualGrossSalaryPence: poundsToPence(40000),
    region: 'scotland',
    taxCode: '1257L',
  });
  const selfEmployedExample = calculateSelfEmployedTax({
    taxYearId: '2026-27',
    annualTurnoverPence: poundsToPence(50000),
    allowableExpensesPence: 0,
    region: 'rUK',
  });
  const vatExample = calculateVat({
    taxYearId: '2026-27',
    amountPence: poundsToPence(1000),
    operation: 'add',
    vatRatePercent: 20,
  });
  const holidayExample = calculateAnnualLeave({
    taxYearId: '2026-27',
    basis: 'days',
    daysPerWeek: 5,
    employmentMode: 'full-year',
  });

  const directoryTiles: Array<{
    title: string;
    subtitle: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
  }> = [
    {
      title: 'Salary & Pay',
      subtitle: `${getCalculatorsByCategory('salary-pay-calculators').length} calculators`,
      href: '/salary-pay-calculators/',
      icon: Calculator,
      iconBg: 'bg-[#ECFDF5]',
      iconColor: 'text-[#007958]',
    },
    {
      title: 'Tax & NI',
      subtitle: `${getCalculatorsByCategory('tax-calculators').length} calculators`,
      href: '/tax-calculators/',
      icon: Landmark,
      iconBg: 'bg-[#EFF6FF]',
      iconColor: 'text-[#005EB8]',
    },
    {
      title: 'Pensions',
      subtitle: `${getCalculatorsByCategory('pension-calculators').length} calculators`,
      href: '/pension-calculators/',
      icon: PiggyBank,
      iconBg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#92400E]',
    },
    {
      title: 'Employment',
      subtitle: `${getCalculatorsByCategory('employment-calculators').length} calculators`,
      href: '/employment-calculators/',
      icon: Briefcase,
      iconBg: 'bg-[#F0FDF4]',
      iconColor: 'text-[#006B4E]',
    },
    {
      title: 'Self-Employed',
      subtitle: `${getCalculatorsByCategory('self-employment-calculators').length} calculators`,
      href: '/self-employment-calculators/',
      icon: Receipt,
      iconBg: 'bg-[#EEF2FF]',
      iconColor: 'text-[#3730A3]',
    },
    {
      title: 'Take Home Pay Calculator',
      subtitle: 'Direct tool',
      href: '/take-home-pay-calculator/',
      icon: TrendingUp,
      iconBg: 'bg-[#ECFEFF]',
      iconColor: 'text-[#0E7490]',
    },
    {
      title: 'VAT Calculator',
      subtitle: 'Direct tool',
      href: '/vat-calculator/',
      icon: Percent,
      iconBg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#92400E]',
    },
    {
      title: 'Salary Sacrifice Calculator',
      subtitle: 'Direct tool',
      href: '/salary-sacrifice-calculator/',
      icon: ShieldCheck,
      iconBg: 'bg-[#ECFDF5]',
      iconColor: 'text-[#007958]',
    },
    {
      title: 'Self-Employed Tax',
      subtitle: 'Direct tool',
      href: '/self-employed-tax-calculator/',
      icon: Scale,
      iconBg: 'bg-[#EFF6FF]',
      iconColor: 'text-[#005EB8]',
    },
    {
      title: 'Hourly Wage Calculator',
      subtitle: 'Direct tool',
      href: '/hourly-wage-calculator/',
      icon: Clock,
      iconBg: 'bg-[#F1F5F9]',
      iconColor: 'text-[#172033]',
    },
    {
      title: 'Annual Leave Calculator',
      subtitle: 'Direct tool',
      href: '/annual-leave-calculator/',
      icon: CalendarDays,
      iconBg: 'bg-[#F0FDF4]',
      iconColor: 'text-[#006B4E]',
    },
    {
      title: 'Redundancy Calculator',
      subtitle: 'Direct tool',
      href: '/redundancy-calculator/',
      icon: BookOpen,
      iconBg: 'bg-[#EEF2FF]',
      iconColor: 'text-[#3730A3]',
    },
  ];

  const featuredCards = [
    {
      title: 'Take Home Pay Calculator',
      href: '/take-home-pay-calculator/',
      description:
        'All-in-one 2026/27 UK PAYE net salary calculator supporting England, Wales, NI & Scottish tax bands, pensions, and student loans.',
      badgeNote: '2026/27 Verified',
      scopeNote: 'rUK & Scotland (1257L)',
      icon: TrendingUp,
      iconBg: 'bg-[#ECFDF5]',
      iconColor: 'text-[#007958]',
      footerMetric: `${formatPenceAsGbp(rukExample.monthly.netTakeHomePence, { showZeroDecimals: false })} / mo`,
      stats: [
        {
          label: 'rUK £40k Net',
          value: formatPenceAsGbp(rukExample.netTakeHomeAnnualPence, { showZeroDecimals: false }),
        },
        {
          label: 'Scotland £40k',
          value: formatPenceAsGbp(scotlandExample.netTakeHomeAnnualPence, { showZeroDecimals: false }),
        },
        {
          label: 'Personal Allow.',
          value: formatPenceAsGbp(rukExample.personalAllowancePence, { showZeroDecimals: false }),
        },
      ],
    },
    {
      title: 'Self-Employed Tax Calculator',
      href: '/self-employed-tax-calculator/',
      description:
        'Estimate Income Tax and Class 4/Class 2 National Insurance on UK sole trader and freelance profits, with optional PAYE salary.',
      badgeNote: 'HMRC 2026/27',
      scopeNote: 'Income Tax + Class 4 NI',
      icon: Scale,
      iconBg: 'bg-[#EFF6FF]',
      iconColor: 'text-[#005EB8]',
      footerMetric: `${formatPenceAsGbp(selfEmployedExample.totalTaxAndSelfEmployedNiPence, { showZeroDecimals: false })} tax on £50k`,
      stats: [
        {
          label: '£50k Income Tax',
          value: formatPenceAsGbp(selfEmployedExample.totalIncomeTaxPence, { showZeroDecimals: false }),
        },
        {
          label: 'Class 4 NI',
          value: formatPenceAsGbp(selfEmployedExample.class4NiPence, { showZeroDecimals: false }),
        },
        {
          label: 'Net Profit',
          value: formatPenceAsGbp(selfEmployedExample.netSelfEmployedProfitAfterTaxPence, {
            showZeroDecimals: false,
          }),
        },
      ],
    },
    {
      title: 'VAT Calculator',
      href: '/vat-calculator/',
      description:
        'Add or extract UK VAT from net or gross amounts across 20% standard, 5% reduced, or custom invoice rates with threshold warnings.',
      badgeNote: 'UK VAT Rules',
      scopeNote: 'Add or Remove VAT',
      icon: Percent,
      iconBg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#92400E]',
      footerMetric: `£1,000 + 20% = ${formatPenceAsGbp(vatExample.grossAmountPence, { showZeroDecimals: false })}`,
      stats: [
        { label: 'Standard Rate', value: `${taxConfig.vat.standardRate * 100}%` },
        { label: 'Reduced Rate', value: `${taxConfig.vat.reducedRate * 100}%` },
        {
          label: 'Reg. Threshold',
          value: formatPenceAsGbp(vatExample.registrationThresholdPence, { showZeroDecimals: false }),
        },
      ],
    },
    {
      title: 'Annual Leave Calculator',
      href: '/annual-leave-calculator/',
      description:
        'Calculate statutory UK holiday entitlement in days or hours for full-time, part-time, irregular-hours, and part-year leavers.',
      badgeNote: 'GOV.UK Statutory',
      scopeNote: '5.6 Weeks Entitlement',
      icon: CalendarDays,
      iconBg: 'bg-[#F0FDF4]',
      iconColor: 'text-[#006B4E]',
      footerMetric: `${holidayExample.statutoryFullYearEntitlement} days full-time cap`,
      stats: [
        { label: 'Statutory Weeks', value: `${taxConfig.holiday.statutoryWeeks} wks` },
        { label: 'Full-Time Cap', value: `${holidayExample.statutoryFullYearEntitlement} days` },
        {
          label: 'Irregular Accrual',
          value: `${(taxConfig.holiday.irregularHoursAccrualPercent * 100).toFixed(2)}%`,
        },
      ],
    },
  ];

  const quickLinkCategories = CATEGORIES.filter((cat) => cat.slug !== 'self-employment-calculators');
  const selfEmployedCategory = CATEGORIES.find((cat) => cat.slug === 'self-employment-calculators');

  return (
    <main>
      <JsonLd data={[buildOrganizationSchema(), buildWebSiteSchema()]} />

      {/* 1. Emerald Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#006B4E] via-[#007958] to-[#005941] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#34D399]/18 blur-3xl" />
          <div className="absolute -right-16 top-8 h-72 w-72 rounded-full bg-[#38BDF8]/14 blur-3xl" />
          <div className="absolute bottom-[-6rem] left-1/2 h-64 w-[34rem] -translate-x-1/2 rounded-full bg-[#FACC15]/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-10 text-center sm:px-6 sm:pb-16 sm:pt-12 lg:px-8">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-3.5 py-1.5 text-xs font-medium text-white/95 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
            <span>United Kingdom · 2026/27 Tax Year</span>
          </div>

          <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {homeSpec.h1}
          </h1>

          <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
            Calculate your UK take-home pay, Income Tax, National Insurance, pension contributions,
            self-employed profits and statutory employment entitlements
          </p>

          <HeroSearch />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-white/90 sm:text-sm">
            <Link
              href="/calculators/"
              className="inline-flex items-center gap-1 hover:text-[#FACC15] hover:underline underline-offset-4"
            >
              <span>Explore Calculators</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <a
              href="#quick-links"
              className="hover:text-[#FACC15] hover:underline underline-offset-4"
            >
              Browse All Tools
            </a>
          </div>
        </div>
      </section>

      {/* 2. Browse Calculators by Category */}
      <section aria-labelledby="browse-categories-heading" className="mx-auto max-w-6xl px-4 py-11 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2
            id="browse-categories-heading"
            className="text-xl font-bold tracking-tight text-[#172033] sm:text-2xl"
          >
            Browse calculators by category
          </h2>
          <Link
            href="/calculators/"
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-[#005EB8] hover:underline underline-offset-4"
          >
            <span>View all {CALCULATORS.length} tools</span>
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {directoryTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="group flex min-h-[68px] items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_6px_22px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#007958] hover:bg-white/95 hover:shadow-[0_12px_28px_-14px_rgba(0,121,88,0.22),inset_0_1px_0_0_rgba(255,255,255,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span className="flex min-w-0 items-center gap-3.5">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${tile.iconBg} ${tile.iconColor}`}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#172033] transition-colors group-hover:text-[#005EB8]">
                      {tile.title}
                    </span>
                    <span className="block truncate text-xs text-[#475569]">{tile.subtitle}</span>
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#94A3B8] transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-[#005EB8] motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Calculators */}
      <section aria-labelledby="featured-calculators-heading" className="mx-auto max-w-6xl px-4 pb-11 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2
            id="featured-calculators-heading"
            className="text-xl font-bold tracking-tight text-[#172033] sm:text-2xl"
          >
            Featured Calculators
          </h2>
          <p className="text-xs font-medium text-[#475569]">
            Live 2026/27 HMRC &amp; GOV.UK calculation previews
          </p>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {featuredCards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.href} className="h-full">
                <Link
                  href={card.href}
                  className="group flex h-full flex-col justify-between rounded-xl border-[1.5px] border-[#EAB308]/80 bg-white/82 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.94)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#007958] hover:bg-white/95 hover:shadow-[0_16px_36px_-14px_rgba(0,121,88,0.22),inset_0_1px_0_0_rgba(255,255,255,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${card.iconBg} ${card.iconColor}`}
                        >
                          <Icon aria-hidden="true" className="h-5 w-5" />
                        </span>
                        <p className="truncate text-xs font-medium text-[#475569]">
                          <span className="font-semibold text-[#92400E]">Featured</span>
                          <span aria-hidden="true" className="mx-1.5 text-[#94A3B8]">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#005EB8]">
                            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>{card.badgeNote}</span>
                          </span>
                          <span aria-hidden="true" className="mx-1.5 text-[#94A3B8]">
                            ·
                          </span>
                          <span>{card.scopeNote}</span>
                        </p>
                      </div>
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-[#172033] transition-colors group-hover:text-[#005EB8]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#475569]">
                      {card.description}
                    </p>

                    {/* 3 Metric Preview Strip */}
                    <div className="mt-4 grid grid-cols-3 divide-x divide-[#E2E8F0]/80 rounded-lg border border-white/80 bg-[#F4F7FA]/75 py-2.5 backdrop-blur-sm">
                      {card.stats.map((stat) => (
                        <div key={stat.label} className="px-1.5 text-center sm:px-2.5">
                          <p className="truncate text-[11px] font-medium text-[#475569]">
                            {stat.label}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-sm font-bold tabular-nums text-[#172033] sm:text-base">
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#006B4E]">
                      {card.footerMetric}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#005EB8] transition-colors group-hover:text-[#004A94] whitespace-nowrap shrink-0">
                      <span>Open calculator</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                      />
                    </span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Two Split Promo Banner Cards */}
      <section aria-label="Highlighted calculator and guides" className="mx-auto max-w-6xl px-4 pb-11 sm:px-6 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:flex-row sm:items-center sm:gap-5 sm:p-6">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#007958]">
              <Calculator aria-hidden="true" className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[#172033]">
                Calculate your 2026/27 take-home pay
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                Check monthly net salary across England, Scotland, Wales &amp; NI with pension and
                tax deductions.
              </p>
              <Link
                href="/take-home-pay-calculator/"
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#172033] shadow-sm hover:bg-[#EAB308] transition-colors whitespace-nowrap"
              >
                <span>Open Pay Calculator</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:flex-row sm:items-center sm:gap-5 sm:p-6">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#005EB8]">
              <BookOpen aria-hidden="true" className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[#172033]">UK Tax &amp; Payroll Guides</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                Read clear, verified guides on Income Tax bands, Scottish rates, salary sacrifice,
                and statutory pay.
              </p>
              <Link
                href="/blog/"
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#005EB8] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#004A94] transition-colors whitespace-nowrap"
              >
                <span>Explore blog</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Quick Links Directory */}
      <section
        id="quick-links"
        aria-labelledby="quick-links-heading"
        className="mx-auto max-w-6xl px-4 pb-11 sm:px-6 lg:px-8"
      >
        <h2
          id="quick-links-heading"
          className="text-xl font-bold tracking-tight text-[#172033] sm:text-2xl"
        >
          Quick links
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinkCategories.map((category) => {
            const tools = getCalculatorsByCategory(category.slug);
            return (
              <div
                key={category.slug}
                className="rounded-xl border border-white/80 bg-white/65 p-4 ring-1 ring-[#E2E8F0]/80 backdrop-blur-md shadow-[0_6px_22px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.9)] sm:p-5"
              >
                <h3 className="text-sm font-bold text-[#172033]">
                  <Link href={category.url} className="hover:text-[#005EB8]">
                    {tools.length} tools in {category.shortName}
                  </Link>
                </h3>
                <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                  {tools.map((tool, index) => (
                    <span key={tool.id}>
                      <Link
                        href={tool.url}
                        className="hover:text-[#005EB8] hover:underline underline-offset-2"
                      >
                        {tool.name}
                      </Link>
                      {index < tools.length - 1 && (
                        <span aria-hidden="true" className="mx-1.5 text-[#94A3B8]">
                          |
                        </span>
                      )}
                    </span>
                  ))}
                </p>
              </div>
            );
          })}
        </div>

        {selfEmployedCategory && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/80 bg-white/65 px-5 py-3.5 text-xs text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-md shadow-[0_6px_20px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.9)]">
            <div>
              <Link
                href={selfEmployedCategory.url}
                className="font-bold text-[#172033] hover:text-[#005EB8]"
              >
                {selfEmployedCategory.name}:
              </Link>{' '}
              {getCalculatorsByCategory('self-employment-calculators').map((tool, idx, arr) => (
                <span key={tool.id}>
                  <Link
                    href={tool.url}
                    className="hover:text-[#005EB8] hover:underline underline-offset-2"
                  >
                    {tool.name}
                  </Link>
                  {idx < arr.length - 1 && (
                    <span aria-hidden="true" className="mx-1.5 text-[#94A3B8]">
                      |
                    </span>
                  )}
                </span>
              ))}
            </div>
            <Link
              href="/calculators/"
              className="font-semibold text-[#005EB8] hover:underline underline-offset-4 whitespace-nowrap"
            >
              Open full directory
            </Link>
          </div>
        )}
      </section>

      {/* 6. About & Trust Section */}
      <section aria-labelledby="about-site-heading" className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="border-t border-[#E2E8F0] pt-8">
          <h2 id="about-site-heading" className="text-lg font-bold text-[#172033] sm:text-xl">
            About {SITE_CONFIG.brandName}, UK Payroll &amp; Tax Reference Tools
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[#475569]">
            {SITE_CONFIG.brandName} is a free, independent online platform helping UK employees,
            part-time staff, sole traders, freelancers, and employers estimate take-home pay, Income
            Tax, National Insurance, workplace pensions, VAT, and statutory employment entitlements
            for the 2026/27 tax year across England, Wales, Scotland, and Northern Ireland.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#006B4E]">
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Verified against 2026/27 HMRC, GOV.UK &amp; ACAS publications</span>
            </span>
            <span aria-hidden="true" className="text-[#94A3B8]">
              ·
            </span>
            <Link
              href="/about/#verification-methodology"
              className="font-semibold text-[#005EB8] hover:underline underline-offset-4"
            >
              Read our editorial &amp; verification standards
            </Link>
            <span aria-hidden="true" className="text-[#94A3B8]">
              ·
            </span>
            <Link
              href="/contact/"
              className="font-medium text-[#475569] hover:text-[#005EB8] hover:underline underline-offset-4"
            >
              Report a rate update
            </Link>
          </div>

          <details className="group mt-3">
            <summary className="inline-flex min-h-[36px] cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-[#172033] hover:text-[#005EB8]">
              <span>Why use My Work Calculators?</span>
              <ChevronDown
                aria-hidden="true"
                className="h-4 w-4 transition-transform group-open:rotate-180"
              />
            </summary>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOMEPAGE_TRUST_PILLARS.map((pillar) => (
                <div
                  key={pillar.number}
                  className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_6px_22px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5"
                >
                  <p className="font-mono text-xs font-bold text-[#006B4E]">{pillar.number}.</p>
                  <h3 className="mt-1.5 text-sm font-bold text-[#172033]">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </details>
        </div>
      </section>

      {/* 7. Visible FAQs (matching FAQPage schema) */}
      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <FaqSection faqs={HOMEPAGE_FAQS} />
      </div>
    </main>
  );
}
