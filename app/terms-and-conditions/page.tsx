import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SITE_CONFIG } from '@/data/routes';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms and Conditions | My Work Calculators',
  description:
    'Terms of use governing access to My Work Calculators UK salary, tax, pension, and statutory employment tools and guides.',
  canonicalPath: '/terms-and-conditions/',
});

export default function TermsAndConditionsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Terms & Conditions', url: '/terms-and-conditions/' },
        ]}
      />

      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">Last updated: 14 December 2026</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Terms &amp; Conditions
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          By accessing {SITE_CONFIG.domain}, you agree to these terms governing your use of{' '}
          {SITE_CONFIG.brandName}.
        </p>
      </header>

      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8 text-sm leading-relaxed text-[#172033]">
        <section>
          <h2 className="text-lg font-bold text-[#172033]">1. Informational Use Only</h2>
          <p className="mt-2 text-[#475569]">
            All calculators, tables, worked examples, and guides on {SITE_CONFIG.brandName} are
            provided strictly for general informational and illustrative planning purposes. They do
            not constitute regulated tax, financial, accounting, pension, or employment law advice.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">2. No Guarantee of Exact Payroll Outcomes</h2>
          <p className="mt-2 text-[#475569]">
            While we verify published 2026/27 thresholds against official UK Government and statutory
            sources, real payroll runs and HMRC Self Assessment calculations depend on cumulative
            tax-period history, employer-specific schemes, benefits in kind, and individual coding
            notices. Please read our full{' '}
            <Link href="/disclaimer/" className="font-medium text-[#005EB8] hover:underline">
              Disclaimer
            </Link>{' '}
            and{' '}
            <Link href="/about/#verification-methodology" className="font-medium text-[#005EB8] hover:underline">
              Verification Standards
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">3. Permitted Use &amp; Intellectual Property</h2>
          <p className="mt-2 text-[#475569]">
            You may use our calculators for personal, educational, or internal business estimation.
            Automated scraping, mirroring, or republishing of our editorial guides and calculator
            interfaces without prior permission is prohibited.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">4. External Links &amp; Governing Law</h2>
          <p className="mt-2 text-[#475569]">
            We link to official external resources such as GOV.UK and NHSBSA for verification; we
            are not responsible for the availability or content of third-party websites. These
            terms are governed by the laws of England and Wales (without limiting mandatory consumer
            rights elsewhere in the United Kingdom). To report an issue, visit our{' '}
            <Link href="/contact/" className="font-medium text-[#005EB8] hover:underline">
              Contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
