import type { Metadata } from 'next';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { CategoryPageView } from '@/components/directory/CategoryPageView';

const spec = KEYWORD_MAP['tax-calculators'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: '/tax-calculators/',
});

export default function TaxCalculatorsPage() {
  return <CategoryPageView slug="tax-calculators" />;
}
