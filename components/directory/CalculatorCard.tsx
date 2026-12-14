import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { CalculatorDefinition } from '@/data/routes';
import { getCalculatorVisual } from '@/components/shared/calculatorVisuals';

interface CalculatorCardProps {
  calculator: CalculatorDefinition;
}

export function CalculatorCard({ calculator }: CalculatorCardProps) {
  const visual = getCalculatorVisual({
    id: calculator.id,
    href: calculator.url,
    categorySlug: calculator.primaryCategory,
  });
  const Icon = visual.icon;

  const statusLabel =
    calculator.status === 'optional-pending-verification'
      ? 'Pending NHS Pay Circular'
      : '2026/27 Tax Year';

  return (
    <article className="h-full">
      <Link
        href={calculator.url}
        className={`group flex h-full flex-col justify-between rounded-xl bg-white/80 p-4 backdrop-blur-md shadow-[0_6px_24px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-[0_14px_32px_-14px_rgba(0,121,88,0.22),inset_0_1px_0_0_rgba(255,255,255,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-6 ${
          calculator.popular
            ? 'border-[1.5px] border-[#EAB308]/80 hover:border-[#007958]'
            : 'border border-[#E2E8F0]/90 hover:border-[#007958]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <span
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${visual.iconBg} ${visual.iconColor}`}
            >
              <Icon aria-hidden="true" className="h-5 w-5" />
            </span>

            <p className="pt-0.5 text-right text-xs font-medium text-[#475569]">
              <span>{visual.categoryName}</span>
              {calculator.popular && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-[#94A3B8]">
                    ·
                  </span>
                  <span className="font-semibold text-[#92400E]">Popular</span>
                </>
              )}
              {calculator.recentlyAdded && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-[#94A3B8]">
                    ·
                  </span>
                  <span className="font-semibold text-[#006B4E]">New</span>
                </>
              )}
            </p>
          </div>

          <h3 className="mt-4 text-[17px] font-bold leading-snug text-[#172033] transition-colors group-hover:text-[#005EB8]">
            {calculator.name}
          </h3>

          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#475569]">
            {calculator.summary}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
          <span className="text-xs font-medium text-[#475569]">{statusLabel}</span>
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
}
