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
      <header className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:p-10">
        <p className="text-sm font-semibold text-[#006B4E]">
          2026/27 UK Tax Year · {calculators.length} Tools
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {keywordSpec.h1}
        </h1>

        <div className="mt-5 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {content.introParagraphs.map((paragraph, idx) => (
              <p key={idx} className="text-base leading-relaxed text-[#172033]">
                {paragraph}
              </p>
            ))}
          </div>

          <aside className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] p-5">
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
              className="flex min-h-[44px] flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 hover:border-[#007958]/50 transition-colors"
            >
              <div>
                <p className="text-sm font-bold text-[#172033]">{other.name}</p>
                <p className="mt-1 text-xs text-[#475569] line-clamp-2">{other.description}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#005EB8]">
                Browse category <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
