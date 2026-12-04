import type { Metadata } from 'next';
import { getCategoryBySlug, type CategorySlug } from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CalculatorDirectoryClient } from '@/components/directory/CalculatorDirectoryClient';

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
          Search or filter our complete collection of UK salary, Income Tax, National Insurance,
          self-employed, pension, and statutory employment calculators.
        </p>
      </header>

      <CalculatorDirectoryClient
        initialQuery={initialQuery}
        initialCategory={initialCategory}
      />
    </main>
  );
}
