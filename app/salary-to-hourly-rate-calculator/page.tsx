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
      <div className="mt-4 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#475569]">
        <p>
          Explore related 2026/27 UK pay tools: see your full payslip deductions in our{' '}
          <Link
            href="/take-home-pay-calculator/"
            className="font-semibold text-[#005EB8] hover:underline"
          >
            take home pay calculator
          </Link>
          , model shift wages in our{' '}
          <Link
            href="/hourly-wage-calculator/"
            className="font-semibold text-[#005EB8] hover:underline"
          >
            hourly wage calculator
          </Link>
          , calculate pro-rata hours in our{' '}
          <Link
            href="/part-time-salary-calculator/"
            className="font-semibold text-[#005EB8] hover:underline"
          >
            part-time salary calculator
          </Link>
          , compare pension tax savings with our{' '}
          <Link
            href="/salary-sacrifice-calculator/"
            className="font-semibold text-[#005EB8] hover:underline"
          >
            salary sacrifice calculator
          </Link>
          , or estimate sole trader profits with our{' '}
          <Link
            href="/self-employed-tax-calculator/"
            className="font-semibold text-[#005EB8] hover:underline"
          >
            self-employed tax calculator
          </Link>
          .
        </p>
        <p className="text-xs text-[#64748B]">
          <strong className="text-[#172033]">Not tax advice:</strong> Figures reflect 2026/27 HMRC thresholds for estimation only and do not constitute tax, payroll or financial advice.
        </p>
      </div>
    </CalculatorPageLayout>
  );
}
