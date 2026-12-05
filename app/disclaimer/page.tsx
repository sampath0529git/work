import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SITE_CONFIG } from '@/data/routes';

export const metadata: Metadata = buildPageMetadata({
  title: 'Disclaimer | My Work Calculators',
  description:
    'Important disclaimer regarding UK tax, payroll, pension drawdown, and statutory employment estimates on My Work Calculators.',
  canonicalPath: '/disclaimer/',
});

export default function DisclaimerPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Disclaimer', url: '/disclaimer/' },
        ]}
      />

      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">Important Notice · 2026/27 Tax Year</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Disclaimer
        </h1>
      </header>

      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8 text-sm leading-relaxed text-[#172033]">
        <section className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-5 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <h2 className="text-base font-bold text-[#172033]">Standard Estimate Disclaimer</h2>
          <p className="mt-2 text-[#172033]">
            These calculators provide estimates for general information purposes only. Results may
            differ from actual payroll calculations, HMRC assessments or individual circumstances.
            They are not a substitute for professional tax, financial or legal advice.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">Why Actual Figures May Differ</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[#475569]">
            <li>
              Cumulative PAYE adjustments, Week 1 / Month 1 (emergency) tax codes, or in-year coding
              changes issued by HMRC.
            </li>
            <li>
              Non-standard National Insurance categories, multiple simultaneous employments, or
              director annual NI calculation methods.
            </li>
            <li>
              Contractual enhancements (such as enhanced company maternity, sick, or redundancy
              schemes) above statutory minimums.
            </li>
            <li>
              Illustrative pension drawdown projections assume steady returns and inflation; real
              investment values can fall as well as rise.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">Verification &amp; Official Sources</h2>
          <p className="mt-2 text-[#475569]">
            Always confirm formal tax liabilities, student loan balances, and statutory entitlements
            using your employer&rsquo;s payroll team, your HMRC Personal Tax Account, ACAS, or a
            chartered accountant. You can review all calculators in our{' '}
            <Link href="/calculators/" className="font-medium text-[#005EB8] hover:underline">
              UK Calculators Directory
            </Link>
            , or return to the{' '}
            <Link href="/" className="font-medium text-[#005EB8] hover:underline">
              {SITE_CONFIG.brandName} homepage
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
