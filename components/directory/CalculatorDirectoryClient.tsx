'use client';

import { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { CALCULATORS, CATEGORIES, type CategorySlug } from '@/data/routes';
import { searchCalculators } from '@/lib/search/calculators';
import { CalculatorCard } from './CalculatorCard';

interface CalculatorDirectoryClientProps {
  initialQuery?: string;
  initialCategory?: CategorySlug | 'all';
}

export function CalculatorDirectoryClient({
  initialQuery = '',
  initialCategory = 'all',
}: CalculatorDirectoryClientProps) {
  const router = useRouter();
  const inputId = useId();
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>(initialCategory);

  const isFiltered = query.trim().length > 0 || selectedCategory !== 'all';

  const filteredCalculators = useMemo(() => {
    return searchCalculators({
      query,
      category: selectedCategory,
      includeOptional: true,
    });
  }, [query, selectedCategory]);

  const popularCalculators = useMemo(
    () => CALCULATORS.filter((calc) => calc.popular),
    [],
  );

  const recentlyAddedCalculators = useMemo(
    () => CALCULATORS.filter((calc) => calc.recentlyAdded),
    [],
  );

  function syncUrl(nextQuery: string, nextCategory: CategorySlug | 'all') {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set('q', nextQuery.trim());
    if (nextCategory !== 'all') params.set('category', nextCategory);
    const qs = params.toString();
    router.replace(qs ? `/calculators/?${qs}` : '/calculators/', { scroll: false });
  }

  function handleQueryChange(nextValue: string) {
    setQuery(nextValue);
    syncUrl(nextValue, selectedCategory);
  }

  function handleCategoryChange(nextCategory: CategorySlug | 'all') {
    setSelectedCategory(nextCategory);
    syncUrl(query, nextCategory);
  }

  function handleResetFilters() {
    setQuery('');
    setSelectedCategory('all');
    router.replace('/calculators/', { scroll: false });
  }

  return (
    <div className="space-y-12">
      {/* Search & Filter Toolbar */}
      <section aria-label="Search and filter calculators" className="rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-5 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <label htmlFor={inputId} className="sr-only">
              Search UK salary, tax, pension, and employment calculators
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]"
            />
            <input
              id={inputId}
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search by calculator name, tax type, or question (e.g. take home, VAT, redundancy)..."
              className="h-11 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] pl-10 pr-10 text-sm text-[#172033] placeholder:text-[#475569] focus:border-[#007958] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007958]/25"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQueryChange('')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#475569] hover:bg-[#E2E8F0]/60 hover:text-[#172033]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>

          <p className="text-sm font-medium tabular-nums text-[#475569] shrink-0">
            Showing {filteredCalculators.length} of {CALCULATORS.length} tools
          </p>
        </div>

        {/* Interactive Category Filter Tabs */}
        <div
          role="group"
          aria-label="Filter by calculator category"
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-4"
        >
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`min-h-[44px] rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
              selectedCategory === 'all'
                ? 'bg-[#007958] text-white'
                : 'bg-[#F4F7FA] text-[#172033] border border-[#E2E8F0] hover:bg-[#E2E8F0]/60'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category.slug}
              type="button"
              onClick={() => handleCategoryChange(category.slug)}
              className={`min-h-[44px] rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                selectedCategory === category.slug
                  ? 'bg-[#007958] text-white'
                  : 'bg-[#F4F7FA] text-[#172033] border border-[#E2E8F0] hover:bg-[#E2E8F0]/60'
              }`}
            >
              {category.shortName}
            </button>
          ))}

          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[44px] px-3 py-2 text-sm font-semibold text-[#005EB8] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Popular & Recently Added (shown when unfiltered) */}
      {!isFiltered && (
        <div className="grid gap-10 lg:grid-cols-2">
          <section aria-labelledby="popular-heading" className="space-y-4">
            <h2 id="popular-heading" className="text-xl font-bold text-[#172033]">
              Popular UK Calculators
            </h2>
            <div className="divide-y divide-[#E2E8F0]/80 overflow-hidden rounded-xl border border-[#E2E8F0]/90 bg-white/80 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
              {popularCalculators.map((calc) => (
                <Link
                  key={calc.id}
                  href={calc.url}
                  className="group flex min-h-[52px] items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F4F7FA]/75 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#005EB8]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#172033] transition-colors group-hover:text-[#005EB8]">
                      {calc.name}
                    </p>
                    <p className="text-xs text-[#475569] line-clamp-1">{calc.summary}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#005EB8] whitespace-nowrap shrink-0 group-hover:underline underline-offset-4">
                    Open →
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section aria-labelledby="recent-heading" className="space-y-4">
            <h2 id="recent-heading" className="text-xl font-bold text-[#172033]">
              Recently Added for 2026/27
            </h2>
            <div className="divide-y divide-[#E2E8F0]/80 overflow-hidden rounded-xl border border-[#E2E8F0]/90 bg-white/80 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
              {recentlyAddedCalculators.map((calc) => (
                <Link
                  key={calc.id}
                  href={calc.url}
                  className="group flex min-h-[52px] items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F4F7FA] transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#005EB8]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#172033] transition-colors group-hover:text-[#005EB8]">
                      {calc.name}
                    </p>
                    <p className="text-xs text-[#475569] line-clamp-1">{calc.summary}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#006B4E] whitespace-nowrap shrink-0">
                    2026/27 →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Full / Filtered Grid */}
      <section aria-labelledby="all-tools-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="all-tools-heading" className="text-2xl font-bold tracking-tight text-[#172033]">
            {isFiltered ? 'Matching Calculators' : 'All UK Work Calculators'}
          </h2>
          {query.trim() && (
            <p className="text-sm text-[#475569]">
              Results for &ldquo;{query.trim()}&rdquo;
            </p>
          )}
        </div>

        {filteredCalculators.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCalculators.map((calc) => (
              <CalculatorCard key={calc.id} calculator={calc} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-8 text-center backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
            <p className="text-base font-semibold text-[#172033]">
              No calculators matched your search
            </p>
            <p className="mt-2 text-sm text-[#475569]">
              Try searching for a broader UK payroll term such as &ldquo;take home&rdquo;,
              &ldquo;VAT&rdquo;, &ldquo;pension&rdquo;, or &ldquo;holiday&rdquo;.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#172033] hover:bg-[#EAB308]"
            >
              Show All Calculators
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
