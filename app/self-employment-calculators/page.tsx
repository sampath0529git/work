import type { Metadata } from 'next';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { CategoryPageView } from '@/components/directory/CategoryPageView';

const spec = KEYWORD_MAP['self-employment-calculators'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: '/self-employment-calculators/',
});

export default function SelfEmploymentCalculatorsPage() {
  return <CategoryPageView slug="self-employment-calculators" />;
}
