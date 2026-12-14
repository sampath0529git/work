import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORIES, getCategoryBySlug, type CategorySlug } from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CalculatorDirectoryClient } from '@/components/directory/CalculatorDirectoryClient';
import { EditorialReviewCard } from '@/components/shared/EditorialReviewCard';

interface DirectoryPageProps {
  searchParams: Promise<{ q?: string; category?: string }>;
}

const directorySpec = KEYWORD_MAP.directory;

export async function generateMetadata({ searchParams }: DirectoryPageProps): Promise<Metadata> {
  const params = await searchParams;
  const hasFilterParams = Boolean(params.q?.trim() || params.category?.trim());

  return buildPageMetadata({
    title: directorySpec.seoTitle,
    description: directorySpec.metaDescription,
    canonicalPath: '/calculators/',
    noindex: hasFilterParams,
  });
}

export default async function CalculatorsDirectoryPage({ searchParams }: DirectoryPageProps) {
  const params = await searchParams;
  const initialQuery = params.q ?? '';
  const matchedCategory = params.category ? getCategoryBySlug(params.category) : undefined;
  const initialCategory: CategorySlug | 'all' = matchedCategory ? matchedCategory.slug : 'all';

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Calculators', url: '/calculators/' },
        ]}
      />

      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">
          2026/27 UK Tax Year Directory
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {directorySpec.h1}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#475569]">
          Search or filter all 24 free UK calculators for 2026/27 take-home pay, hourly wages,
          self-employed &amp; IR35 tax, National Insurance, pensions, annual leave, and statutory pay.
        </p>
      </header>

      <CalculatorDirectoryClient
        initialQuery={initialQuery}
        initialCategory={initialCategory}
      />

      {/* Helpful 2026/27 Statutory Reference & Category Links */}
      <section
        aria-labelledby="directory-tax-year-summary"
        className="mt-12 rounded-xl border border-[#E2E8F0]/90 bg-white/85 p-6 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
      >
        <h2 id="directory-tax-year-summary" className="text-xl font-bold text-[#172033]">
          2026/27 UK Payroll &amp; Tax Thresholds Built Into Every Tool
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          All 24 tools in this directory share a unified 2026/27 configuration (6 April 2026 to 5 April 2027) covering England, Wales, Northern Ireland, and Scottish Income Tax bands, Class 1/2/3/4 National Insurance thresholds, April 2026 National Living Wage increases, and Employment Rights Act 2025 statutory sick pay reforms.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-[#006B4E]">PAYE &amp; Personal Tax</p>
            <p className="mt-1 text-sm font-bold text-[#172033]">£12,570 Tax-Free (1257L)</p>
            <p className="mt-1 text-xs text-[#475569]">
              rUK 20%/40%/45% bands and 6 Scottish rates (19%–48%), plus £100k allowance taper.
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-[#006B4E]">National Insurance</p>
            <p className="mt-1 text-sm font-bold text-[#172033]">8%/2% Class 1 · 15% Employer</p>
            <p className="mt-1 text-xs text-[#475569]">
              Employee NI starts at £12,570; Employer NI is 15% above £5,000 with £10,500 allowance.
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-[#006B4E]">Wages &amp; Statutory Pay</p>
            <p className="mt-1 text-sm font-bold text-[#172033]">£12.71/hr NLW · £123.25 SSP</p>
            <p className="mt-1 text-xs text-[#475569]">
              Day-1 SSP from 6 April 2026, £194.32/wk SMP, and £751/wk GB redundancy cap.
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-[#006B4E]">Self-Employed &amp; Contractors</p>
            <p className="mt-1 text-sm font-bold text-[#172033]">6%/2% Class 4 · £90k VAT</p>
            <p className="mt-1 text-xs text-[#475569]">
              £1,000 trading allowance, 10.75%/35.75% dividend rates, and £50k MTD check.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-[#E2E8F0] pt-5">
          <p className="text-xs font-semibold tracking-wide text-[#475569] uppercase">
            Browse by UK Calculator Hub
          </p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {CATEGORIES.map((category) => (
              <Link
                key={category.slug}
                href={category.url}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#007958]/60 hover:bg-white hover:text-[#005EB8]"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <EditorialReviewCard
        subjectLabel="all 24 UK salary, tax, pension, and statutory employment calculators"
        className="mt-8"
      />
    </main>
  );
}
