import {
  Briefcase,
  Calculator,
  CalendarDays,
  Clock,
  Landmark,
  Percent,
  PiggyBank,
  Receipt,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { CALCULATORS, CATEGORIES, type CategorySlug } from '@/data/routes';

export interface CalculatorVisualStyle {
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  categoryName: string;
}

const CATEGORY_VISUALS: Record<
  CategorySlug,
  { icon: React.ComponentType<{ className?: string }>; iconBg: string; iconColor: string }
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

const CALCULATOR_ICON_OVERRIDES: Record<string, React.ComponentType<{ className?: string }>> = {
  'take-home-pay': TrendingUp,
  'hourly-wage': Clock,
  vat: Percent,
  'salary-sacrifice': ShieldCheck,
  'self-employed-tax': Scale,
  'sole-trader-tax': Scale,
  ir35: Scale,
  'annual-leave': CalendarDays,
};

export function getCalculatorVisual(params: {
  id?: string;
  href?: string;
  categorySlug?: CategorySlug;
}): CalculatorVisualStyle {
  const matched =
    (params.id ? CALCULATORS.find((c) => c.id === params.id) : undefined) ??
    (params.href ? CALCULATORS.find((c) => c.url === params.href) : undefined);

  const categorySlug: CategorySlug =
    params.categorySlug ?? matched?.primaryCategory ?? 'salary-pay-calculators';

  const base = CATEGORY_VISUALS[categorySlug];
  const calcId = params.id ?? matched?.id;
  const icon = (calcId ? CALCULATOR_ICON_OVERRIDES[calcId] : undefined) ?? base.icon;
  const categoryName =
    CATEGORIES.find((cat) => cat.slug === categorySlug)?.shortName ?? 'Calculator';

  return {
    icon,
    iconBg: base.iconBg,
    iconColor: base.iconColor,
    categoryName,
  };
}
