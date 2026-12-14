import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CALCULATORS, type CategorySlug } from '@/data/routes';
import { getCalculatorVisual } from './calculatorVisuals';

export interface RelatedCalculatorItem {
  href: string;
  title: string;
  summary?: string;
  categorySlug?: CategorySlug;
  id?: string;
}

interface RelatedCalculatorsSectionProps {
  items: readonly RelatedCalculatorItem[];
  heading?: string;
  headingId?: string;
  subtitle?: string;
  columns?: 2 | 3;
  footerNote?: string;
  className?: string;
}

export function RelatedCalculatorsSection({
  items,
  heading = 'Related UK Calculators',
  headingId = 'related-heading',
  subtitle,
  columns = 3,
  footerNote,
  className = '',
}: RelatedCalculatorsSectionProps) {
  if (items.length === 0) return null;

  const gridColsClass =
    columns === 2 ? 'grid gap-4 sm:grid-cols-2' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section aria-labelledby={headingId} className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id={headingId}
            className="text-xl font-bold tracking-tight text-[#172033] sm:text-2xl"
          >
            {heading}
          </h2>
          {subtitle && (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#475569]">{subtitle}</p>
          )}
        </div>
        <Link
          href="/calculators/"
          className="inline-flex min-h-[36px] items-center gap-1 text-sm font-semibold text-[#005EB8] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
        >
          <span>All calculators</span>
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>

      <div className={`mt-5 ${gridColsClass}`}>
        {items.map((item) => {
          const matched =
            (item.id ? CALCULATORS.find((c) => c.id === item.id) : undefined) ??
            CALCULATORS.find((c) => c.url === item.href);
          const visual = getCalculatorVisual({
            id: item.id ?? matched?.id,
            href: item.href,
            categorySlug: item.categorySlug ?? matched?.primaryCategory,
          });
          const Icon = visual.icon;
          const summary = item.summary ?? matched?.summary;

          return (
            <article key={item.href} className="h-full">
              <Link
                href={item.href}
                className="group flex h-full flex-col justify-between rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_6px_24px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#007958] hover:bg-white/95 hover:shadow-[0_14px_32px_-14px_rgba(0,121,88,0.22),inset_0_1px_0_0_rgba(255,255,255,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${visual.iconBg} ${visual.iconColor}`}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-medium text-[#475569]">
                      {visual.categoryName}
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-base font-bold leading-snug text-[#172033] transition-colors group-hover:text-[#005EB8]">
                    {item.title}
                  </h3>

                  {summary && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#475569] sm:text-sm">
                      {summary}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3.5">
                  <span className="text-xs font-medium text-[#475569]">2026/27 UK Tool</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#005EB8] transition-colors group-hover:text-[#004A94] sm:text-sm whitespace-nowrap shrink-0">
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

      {footerNote && <p className="mt-4 text-xs text-[#475569]">{footerNote}</p>}
    </section>
  );
}
