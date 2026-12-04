import type { Metadata } from 'next';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { CategoryPageView } from '@/components/directory/CategoryPageView';

const spec = KEYWORD_MAP['employment-calculators'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: '/employment-calculators/',
});

export default function EmploymentCalculatorsPage() {
  return <CategoryPageView slug="employment-calculators" />;
}
