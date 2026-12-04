import type { Metadata } from 'next';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { CategoryPageView } from '@/components/directory/CategoryPageView';

const spec = KEYWORD_MAP['salary-pay-calculators'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: '/salary-pay-calculators/',
});

export default function SalaryPayCalculatorsPage() {
  return <CategoryPageView slug="salary-pay-calculators" />;
}
