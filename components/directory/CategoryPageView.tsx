import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import {
  CATEGORIES,
  getCalculatorsByCategory,
  getCategoryBySlug,
  type CategorySlug,
} from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { CATEGORY_CONTENT } from '@/data/categories';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CalculatorCard } from '@/components/directory/CalculatorCard';
import { FaqSection } from '@/components/shared/FaqSection';

interface CategoryPageViewProps {
  slug: CategorySlug;
}

export function CategoryPageView({ slug }: CategoryPageViewProps) {
  const category = getCategoryBySlug(slug);
  const keywordSpec = KEYWORD_MAP[slug];
  const content = CATEGORY_CONTENT[slug];

  if (!category || !keywordSpec || !content) {
    return null;
  }

  const calculators = getCalculatorsByCategory(slug);
  const otherCategories = CATEGORIES.filter((cat) => cat.slug !== slug);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Calculators', url: '/calculators/' },
          { name: category.name, url: category.url },
        ]}
      />

      {/* Category Header & Editorial Intro (150+ words) */}
      <header className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8 lg:p-10">
        <p className="text-sm font-semibold text-[#006B4E]">
          2026/27 UK Tax Year · {calculators.length} Tools
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {keywordSpec.h1}
        </h1>

        <div className="mt-5 grid gap-8 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            {content.introParagraphs.map((paragraph, idx) => (
              <p key={idx} className="text-base leading-relaxed text-[#172033]">
                {paragraph}
              </p>
            ))}
          </div>

          <aside className="min-w-0 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5">
            <h2 className="text-sm font-bold text-[#172033]">What These Tools Cover</h2>
            <ul className="mt-3 space-y-2.5">
              {content.keyConsiderations.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#475569]">
                  <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </header>

      {/* Disambiguation Matrix to Prevent Calculator Overlap */}
      <section
        aria-labelledby="which-calculator-heading"
        className="mt-8 rounded-xl border border-[#E2E8F0]/90 bg-white/85 p-5 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
      >
        <h2 id="which-calculator-heading" className="text-lg font-bold text-[#172033]">
          Which {category.shortName} Calculator Should You Use?
        </h2>
        <p className="mt-1 text-sm text-[#475569]">
          Each calculator serves a distinct UK 2026/27 scenario so your results match HMRC and statutory payroll rules without guesswork:
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {content.toolSelector.map((item) => (
            <Link
              key={item.calculatorId}
              href={item.url}
              className="group flex items-start justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors hover:border-[#007958]/60 hover:bg-white"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#172033] group-hover:text-[#005EB8]">
                  {item.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">{item.bestFor}</p>
              </div>
              <ArrowRight
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8] transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* Category Calculators Grid */}
      <section aria-labelledby="category-tools-heading" className="mt-10">
        <h2 id="category-tools-heading" className="text-2xl font-bold tracking-tight text-[#172033]">
          Available {category.shortName} Calculators
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {calculators.map((calc) => (
            <CalculatorCard key={calc.id} calculator={calc} />
          ))}
        </div>
      </section>

      {/* FAQs */}
      <div className="mt-12">
        <FaqSection
          title={`${category.shortName} Frequently Asked Questions`}
          faqs={content.faqs}
        />
      </div>

      {/* Other Categories */}
      <section aria-labelledby="other-categories-heading" className="mt-12 border-t border-[#E2E8F0] pt-10">
        <h2 id="other-categories-heading" className="text-xl font-bold text-[#172033]">
          Explore Other UK Calculator Categories
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {otherCategories.map((other) => (
            <Link
              key={other.slug}
              href={other.url}
              className="group flex min-h-[44px] flex-col justify-between rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_6px_22px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#007958] hover:bg-white/95 hover:shadow-[0_14px_30px_-14px_rgba(0,121,88,0.20),inset_0_1px_0_0_rgba(255,255,255,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5"
            >
              <div>
                <p className="text-sm font-bold text-[#172033] transition-colors group-hover:text-[#005EB8]">
                  {other.name}
                </p>
                <p className="mt-1 text-xs text-[#475569] line-clamp-2">{other.description}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#005EB8]">
                <span>Browse category</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
