import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  Calculator,
  Landmark,
  PiggyBank,
  Receipt,
} from 'lucide-react';
import { CATEGORIES, type CalculatorDefinition, type CategorySlug } from '@/data/routes';

interface CalculatorCardProps {
  calculator: CalculatorDefinition;
}

const CATEGORY_VISUALS: Record<
  CategorySlug,
  {
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
  }
> = {
  'salary-pay-calculators': {
    icon: Calculator,
    iconBg: 'bg-[#ECFDF5]',
    iconColor: 'text-[#007958]',
  },
  'tax-calculators': {
    icon: Landmark,
    iconBg: 'bg-[#EFF6FF]',
    iconColor: 'text-[#005EB8]',
  },
  'pension-calculators': {
    icon: PiggyBank,
    iconBg: 'bg-[#FEF3C7]',
    iconColor: 'text-[#92400E]',
  },
  'employment-calculators': {
    icon: Briefcase,
    iconBg: 'bg-[#F0FDF4]',
    iconColor: 'text-[#006B4E]',
  },
  'self-employment-calculators': {
    icon: Receipt,
    iconBg: 'bg-[#EEF2FF]',
    iconColor: 'text-[#3730A3]',
  },
};

export function CalculatorCard({ calculator }: CalculatorCardProps) {
  const categoryName =
    CATEGORIES.find((cat) => cat.slug === calculator.primaryCategory)?.shortName ?? 'Calculator';
  const visual = CATEGORY_VISUALS[calculator.primaryCategory];
  const CategoryIcon = visual.icon;

  return (
    <article
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[#005EB8] has-[a:focus-visible]:ring-offset-2 ${
        calculator.popular
          ? 'border-[1.5px] border-[#FACC15] hover:border-[#EAB308]'
          : 'border border-[#E2E8F0] hover:border-[#007958]/60'
      }`}
    >
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${visual.iconBg} ${visual.iconColor}`}
            >
              <CategoryIcon aria-hidden="true" className="h-4 w-4" />
            </span>
            <span className="truncate text-xs font-semibold text-[#475569]">{categoryName}</span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {calculator.popular && (
              <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#92400E]">
                Popular
              </span>
            )}
            {calculator.recentlyAdded && (
              <span className="rounded-md bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#006B4E]">
                New
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-4 text-lg font-bold leading-snug text-[#172033] transition-colors group-hover:text-[#005EB8]">
          <Link
            href={calculator.url}
            className="rounded-sm focus:outline-none after:absolute after:inset-0 after:content-['']"
          >
            {calculator.name}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#475569]">
          {calculator.summary}
        </p>
      </div>

      <div
        className={`flex items-center justify-between gap-3 border-t border-[#E2E8F0] px-6 py-3.5 transition-colors ${
          calculator.popular
            ? 'bg-[#FFFDF5] group-hover:bg-[#FEFCE8]'
            : 'bg-[#F8FAFC] group-hover:bg-[#F4F7FA]'
        }`}
      >
        <span className="text-xs font-medium text-[#475569]">
          {calculator.status === 'optional-pending-verification'
            ? 'Pending NHS Pay Circular'
            : '2026/27 Tax Year'}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#005EB8]">
          <span>Open calculator</span>
          <ArrowRight
            aria-hidden="true"
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
          />
        </span>
      </div>
    </article>
  );
}
