import type { Metadata } from 'next';
import { CalculatorPageLayout } from '@/components/calculators/CalculatorPageLayout';
import { HourlyWageCalculatorForm } from '@/components/calculators/forms/SalaryPayCalculators';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';

const id = 'hourly-wage';
const spec = KEYWORD_MAP[id];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

export default function HourlyWageCalculatorPage() {
  const content = getCalculatorContent(id);
  if (!content) return null;
  return (
    <CalculatorPageLayout calculatorId={id} content={content}>
      <HourlyWageCalculatorForm />
    </CalculatorPageLayout>
  );
}
