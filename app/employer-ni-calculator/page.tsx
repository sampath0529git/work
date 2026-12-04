import type { Metadata } from 'next';
import { CalculatorPageLayout } from '@/components/calculators/CalculatorPageLayout';
import { EmployerNiCalculatorForm } from '@/components/calculators/forms/TaxNiCalculators';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';

const id = 'employer-ni';
const spec = KEYWORD_MAP[id];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

export default function EmployerNiCalculatorPage() {
  const content = getCalculatorContent(id);
  if (!content) return null;
  return (
    <CalculatorPageLayout calculatorId={id} content={content}>
      <EmployerNiCalculatorForm />
    </CalculatorPageLayout>
  );
}
