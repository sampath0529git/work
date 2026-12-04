import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES, type CalculatorDefinition } from '@/data/routes';

interface CalculatorCardProps {
  calculator: CalculatorDefinition;
}

export function CalculatorCard({ calculator }: CalculatorCardProps) {
  const categoryName =
    CATEGORIES.find((cat) => cat.slug === calculator.primaryCategory)?.shortName ?? 'Calculator';

  const metadataParts = [
    categoryName,
    calculator.popular ? 'Popular' : null,
    calculator.recentlyAdded ? 'New for 2026/27' : null,
    calculator.status === 'optional-pending-verification' ? 'Pending NHS Pay Circular' : '2026/27',
  ].filter(Boolean);

  return (
    <article
      className={`flex flex-col justify-between overflow-hidden rounded-xl bg-white transition-colors ${
        calculator.popular
          ? 'border-[1.5px] border-[#FACC15] hover:border-[#EAB308]'
          : 'border border-[#E2E8F0] hover:border-[#007958]/50'
      }`}
    >
      <div className="p-6">
        <p className="text-xs font-medium text-[#475569]">
          {metadataParts.join(' · ')}
        </p>
        <h3 className="mt-2 text-lg font-bold text-[#172033]">
          <Link
            href={calculator.url}
            className="hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#005EB8] rounded-sm"
          >
            {calculator.name}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">{calculator.summary}</p>
      </div>

      <div className="border-t border-[#E2E8F0] px-6 py-3.5">
        <Link
          href={calculator.url}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#005EB8] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#005EB8] rounded-sm"
        >
          <span>Open calculator</span>
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
