import type { Metadata } from 'next';
import Link from 'next/link';
import { CalculatorPageLayout } from '@/components/calculators/CalculatorPageLayout';
import { SalaryToHourlyCalculatorForm } from '@/components/calculators/forms/SalaryPayCalculators';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { buildPageMetadata } from '@/lib/seo/metadata';

const id = 'salary-to-hourly-rate';
const spec = KEYWORD_MAP[id];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

export default function SalaryToHourlyRateCalculatorPage() {
  const content = getCalculatorContent(id);
  if (!content) return null;
  return (
    <CalculatorPageLayout calculatorId={id} content={content}>
      <SalaryToHourlyCalculatorForm />
      <p className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#475569]">
        Working fewer hours or days than full-time? Scale a full-time equivalent salary into pro rata pay and statutory holiday with our{' '}
        <Link
          href="/part-time-salary-calculator/"
          className="font-semibold text-[#005EB8] hover:underline"
        >
          part-time salary calculator
        </Link>
        .
      </p>
    </CalculatorPageLayout>
  );
}
