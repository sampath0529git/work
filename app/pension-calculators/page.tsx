import type { Metadata } from 'next';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { CategoryPageView } from '@/components/directory/CategoryPageView';

const spec = KEYWORD_MAP['pension-calculators'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: '/pension-calculators/',
});

export default function PensionCalculatorsPage() {
  return <CategoryPageView slug="pension-calculators" />;
}
