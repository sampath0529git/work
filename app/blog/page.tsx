import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BLOG_CATEGORIES, CALCULATORS } from '@/data/routes';
import { BLOG_ARTICLES } from '@/data/blog/articles';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ArticleCard } from '@/components/blog/ArticleCard';
import { EditorialReviewCard } from '@/components/shared/EditorialReviewCard';
import { EditorialTrustBadge } from '@/components/shared/EditorialTrustBadge';

export const metadata: Metadata = buildPageMetadata({
  title: 'UK Tax, Salary & HR Guides (2026/27) | My Work Calculators',
  description:
    'Plain-English UK guides covering 2026/27 take-home pay, Scottish vs rUK Income Tax, salary sacrifice, self-employed Class 4 NI, VAT, annual leave, and SSP.',
  canonicalPath: '/blog/',
});

export default function BlogHubPage() {
  const popularCalculators = CALCULATORS.filter((calc) => calc.popular);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Guides', url: '/blog/' },
        ]}
      />

      <header className="mb-10 max-w-3xl">
        <p className="text-sm font-semibold text-[#006B4E]">
          My Work Calculators Guides · 2026/27 UK Tax Year
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          UK Salary, Tax &amp; Employment Guides
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          Clear, source-verified UK explainers written in British English to help employees, sole
          traders, freelancers, and employers understand the numbers behind our 2026/27
          calculators. Every guide references primary GOV.UK, HMRC, and ACAS rules so worked
          examples reconcile cleanly with your payslip or Self Assessment return.
        </p>
        <EditorialTrustBadge />
      </header>

      {/* Topic Hubs */}
      <section aria-labelledby="blog-topics-heading" className="mb-12">
        <h2 id="blog-topics-heading" className="text-xl font-bold text-[#172033]">
          Browse by Topic
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {BLOG_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              href={category.url}
              className="flex min-h-[44px] flex-col justify-between rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] transition-all hover:-translate-y-0.5 hover:border-[#007958] hover:bg-white/95"
            >
              <div>
                <h3 className="text-sm font-bold text-[#172033]">{category.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                  {category.description}
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#005EB8]">
                View topic <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Reviewed Guides */}
      <section aria-labelledby="all-guides-heading" className="mb-12">
        <h2 id="all-guides-heading" className="text-2xl font-bold tracking-tight text-[#172033]">
          All Reviewed 2026/27 Guides
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {BLOG_ARTICLES.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </section>

      {/* Linked Calculators */}
      <section
        aria-labelledby="guide-tools-heading"
        className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="guide-tools-heading" className="text-xl font-bold text-[#172033]">
              Run Your Own 2026/27 Numbers
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Every guide pairs directly with our free UK payroll, tax, and statutory calculators.
            </p>
          </div>
          <Link
            href="/calculators/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#005EB8] hover:underline underline-offset-4"
          >
            <span>Browse all {CALCULATORS.length} calculators</span>
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {popularCalculators.map((calc) => (
            <Link
              key={calc.id}
              href={calc.url}
              className="flex min-h-[44px] items-center justify-between rounded-lg border border-white/80 bg-[#F4F7FA]/75 px-4 py-2.5 text-sm font-medium text-[#172033] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm transition-colors hover:border-[#007958]/50 hover:bg-white hover:text-[#005EB8]"
            >
              <span className="truncate">{calc.name}</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#475569]" />
            </Link>
          ))}
        </div>
      </section>

      <EditorialReviewCard
        subjectLabel="all 2026/27 UK tax, payroll, pension, and employment law explainers"
        className="mt-10"
      />
    </main>
  );
}
