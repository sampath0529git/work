import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import {
  BLOG_CATEGORIES,
  getCalculatorById,
  type CalculatorDefinition,
} from '@/data/routes';
import {
  BLOG_ARTICLES,
  BLOG_CATEGORY_GUIDES,
  getBlogArticleBySlug,
  getBlogArticlesByCategory,
  type BlogArticle,
} from '@/data/blog/articles';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { buildArticleSchema } from '@/lib/seo/schema';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ArticleCard } from '@/components/blog/ArticleCard';
import { EditorialReviewCard } from '@/components/shared/EditorialReviewCard';
import { EditorialTrustBadge } from '@/components/shared/EditorialTrustBadge';

export function generateStaticParams() {
  const categoryParams = BLOG_CATEGORIES.map((category) => ({ slug: category.slug }));
  const articleParams = BLOG_ARTICLES.map((article) => ({ slug: article.slug }));
  return [...categoryParams, ...articleParams];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const category = BLOG_CATEGORIES.find((cat) => cat.slug === slug);
  if (category) {
    return buildPageMetadata({
      title: `${category.name} (2026/27)`,
      description: category.description,
      canonicalPath: category.url,
    });
  }

  const article = getBlogArticleBySlug(slug);
  if (article) {
    return buildPageMetadata({
      title: article.seoTitle,
      description: article.metaDescription,
      canonicalPath: article.url,
      type: 'article',
    });
  }

  return buildPageMetadata({
    title: 'Guide Not Found | My Work Calculators',
    description: 'The requested UK tax or employment guide could not be found.',
    canonicalPath: '/blog/',
    noindex: true,
  });
}

export default async function BlogSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // 1. Blog Category Page
  const category = BLOG_CATEGORIES.find((cat) => cat.slug === slug);
  if (category) {
    const articles = getBlogArticlesByCategory(category.slug);
    const categoryGuide = BLOG_CATEGORY_GUIDES[category.slug as BlogArticle['categorySlug']];
    const categoryCalculators = (categoryGuide?.relatedCalculatorIds ?? [])
      .map((id) => getCalculatorById(id))
      .filter((item): item is CalculatorDefinition => Boolean(item));

    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Breadcrumbs
          items={[
            { name: 'Home', url: '/' },
            { name: 'Guides', url: '/blog/' },
            { name: category.name, url: category.url },
          ]}
        />

        <header className="mb-8 rounded-xl border border-[#E2E8F0]/90 bg-white/85 p-5 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8">
          <p className="text-sm font-semibold text-[#006B4E]">UK Guide Topic · 2026/27 Tax Year</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
            {category.name}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#475569]">
            {category.description}
          </p>
          <EditorialTrustBadge />

          {categoryGuide && (
            <div className="mt-6 grid gap-6 border-t border-[#E2E8F0] pt-6 lg:grid-cols-12">
              <div className="space-y-3 text-sm leading-relaxed text-[#172033] lg:col-span-7">
                {categoryGuide.overviewParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <aside className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 lg:col-span-5">
                <h2 className="text-sm font-bold text-[#172033]">
                  2026/27 Statutory Figures &amp; Rules
                </h2>
                <ul className="mt-3 space-y-2">
                  {categoryGuide.keyThresholds.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-[#475569]">
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006B4E]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          )}
        </header>

        <section aria-labelledby="topic-articles-heading">
          <h2 id="topic-articles-heading" className="text-xl font-bold text-[#172033]">
            Published {category.name}
          </h2>
          {articles.length > 0 ? (
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              {articles.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-8 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
              <p className="text-sm text-[#475569]">
                New 2026/27 guides for this topic are being prepared. Explore our interactive UK
                calculators below or browse all reviewed guides.
              </p>
            </div>
          )}
        </section>

        {categoryCalculators.length > 0 && (
          <section
            aria-labelledby="topic-calculators-heading"
            className="mt-10 rounded-xl border border-[#E2E8F0]/90 bg-white/85 p-6 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.92)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 id="topic-calculators-heading" className="text-lg font-bold text-[#172033]">
                  Related Interactive UK Calculators
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  Apply these 2026/27 rules directly to your salary, profit, or statutory claim.
                </p>
              </div>
              {categoryGuide && (
                <Link
                  href={categoryGuide.calculatorHubUrl}
                  className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-[#005EB8] hover:underline underline-offset-4"
                >
                  <span>{categoryGuide.calculatorHubLabel}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              )}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {categoryCalculators.map((calc) => (
                <Link
                  key={calc.id}
                  href={calc.url}
                  className="group flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#172033] transition-colors hover:border-[#007958]/60 hover:bg-white hover:text-[#005EB8]"
                >
                  <span className="truncate">{calc.name}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#475569] group-hover:text-[#005EB8]"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}

        <EditorialReviewCard
          subjectLabel={`${category.name} and verified 2026/27 UK tax & employment thresholds`}
          className="mt-10"
        />

        <div className="mt-10 border-t border-[#E2E8F0] pt-8">
          <h2 className="text-lg font-bold text-[#172033]">Other Guide Topics</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {BLOG_CATEGORIES.filter((c) => c.slug !== category.slug).map((other) => (
              <Link
                key={other.slug}
                href={other.url}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-4 py-2 text-sm font-medium text-[#172033] backdrop-blur-md transition-colors hover:border-[#007958]/50 hover:bg-white hover:text-[#005EB8]"
              >
                {other.name}
              </Link>
            ))}
          </div>
        </div>
      </main>
    );
  }

  // 2. Full Article Page
  const article = getBlogArticleBySlug(slug);
  if (!article) {
    notFound();
  }

  const articleCategory = BLOG_CATEGORIES.find((cat) => cat.slug === article.categorySlug);
  const relatedCalculators = article.relatedCalculatorIds
    .map((id) => getCalculatorById(id))
    .filter((item): item is CalculatorDefinition => Boolean(item));
  const relatedArticles = BLOG_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <JsonLd
        data={buildArticleSchema({
          headline: article.title,
          description: article.metaDescription,
          url: article.url,
          datePublished: article.publishedAt,
          dateModified: article.lastReviewed,
          articleSection: articleCategory?.name ?? 'UK Guides',
        })}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Guides', url: '/blog/' },
          ...(articleCategory ? [{ name: articleCategory.name, url: articleCategory.url }] : []),
          { name: article.title, url: article.url },
        ]}
      />

      <article className="grid gap-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <header className="border-b border-[#E2E8F0] pb-6">
            <p className="text-sm font-semibold text-[#006B4E]">
              {articleCategory?.name ?? 'UK Guide'} · {article.readingMinutes} min read · Published{' '}
              {article.publishedAt} · Last reviewed {article.lastReviewed}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
              {article.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">{article.excerpt}</p>
            <EditorialTrustBadge lastReviewed={article.lastReviewed} />
          </header>

          {/* Mobile/Compact TOC */}
          <nav
            aria-label="Article table of contents"
            className="mt-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5 lg:hidden"
          >
            <p className="text-sm font-bold text-[#172033]">In This Guide</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {article.sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="inline-block py-1 text-[#005EB8] hover:underline"
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Sections */}
          <div className="mt-8 space-y-8">
            {article.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <h2 className="text-2xl font-bold tracking-tight text-[#172033]">
                  {section.heading}
                </h2>
                <div className="mt-3 space-y-4 text-base leading-relaxed text-[#172033]">
                  {section.paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                {section.keyPoints && section.keyPoints.length > 0 && (
                  <div className="mt-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
                    <h3 className="text-sm font-bold text-[#172033]">2026/27 Key Figures</h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#172033]">
                      {section.keyPoints.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Official Sources */}
          <section
            aria-labelledby="article-sources-heading"
            className="mt-10 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
          >
            <h2 id="article-sources-heading" className="text-lg font-bold text-[#172033]">
              Official UK Government &amp; HMRC Sources
            </h2>
            <ul className="mt-3 space-y-2">
              {article.officialSources.map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[#005EB8] hover:underline underline-offset-4"
                  >
                    <span>{src.label}</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <EditorialReviewCard
            lastReviewed={article.lastReviewed}
            subjectLabel="2026/27 UK payroll, tax, and employment guidance"
            className="mt-8"
          />

          {/* Standard Disclaimer */}
          <aside className="mt-6 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5">
            <strong className="text-[#172033]">General Information Only:</strong> These calculators
            and guides provide estimates for general information purposes only. Results may differ
            from actual payroll calculations, HMRC assessments or individual circumstances. They are
            not a substitute for professional tax, financial or legal advice.
          </aside>
        </div>

        {/* Sticky Desktop Sidebar: TOC + Linked Calculators */}
        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <nav
            aria-label="Article contents"
            className="hidden rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] lg:block"
          >
            <h2 className="text-sm font-bold text-[#172033]">In This Guide</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {article.sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block py-1 text-[#475569] hover:text-[#005EB8] hover:underline"
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-6 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <p className="text-xs font-semibold text-[#FACC15]">Interactive Tools</p>
            <h2 className="mt-1 text-lg font-bold">Related UK Calculators</h2>
            <p className="mt-1.5 text-sm text-white/90">
              Test these 2026/27 rules directly with your own figures.
            </p>
            <ul className="mt-4 space-y-2.5">
              {relatedCalculators.map((calc) => (
                <li key={calc.id}>
                  <Link
                    href={calc.url}
                    className="group flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/15 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/25 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span className="truncate">{calc.name}</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
            <h2 className="text-base font-bold text-[#172033]">More 2026/27 Guides</h2>
            <ul className="mt-3 space-y-3">
              {relatedArticles.map((other) => (
                <li key={other.slug}>
                  <Link
                    href={other.url}
                    className="block text-sm font-medium text-[#172033] hover:text-[#005EB8] hover:underline"
                  >
                    {other.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </article>
    </main>
  );
}
