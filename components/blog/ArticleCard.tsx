import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BLOG_CATEGORIES } from '@/data/routes';
import type { BlogArticle } from '@/data/blog/articles';

export function ArticleCard({ article }: { article: BlogArticle }) {
  const category = BLOG_CATEGORIES.find((cat) => cat.slug === article.categorySlug);

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 hover:border-[#007958]/50 transition-colors">
      <div>
        <p className="text-xs font-semibold text-[#006B4E]">
          {category?.name ?? 'UK Guide'} · {article.readingMinutes} min read · Reviewed{' '}
          {article.lastReviewed}
        </p>
        <h2 className="mt-2 text-lg font-bold text-[#172033]">
          <Link href={article.url} className="hover:text-[#005EB8]">
            {article.title}
          </Link>
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">{article.excerpt}</p>
      </div>

      <Link
        href={article.url}
        className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#005EB8] hover:underline underline-offset-4"
      >
        <span>Read guide</span>
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </article>
  );
}
