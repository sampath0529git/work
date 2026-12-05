import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SITE_CONFIG } from '@/data/routes';

export const metadata: Metadata = buildPageMetadata({
  title: 'About My Work Calculators | UK Salary, Tax & Employment Tools',
  description:
    'Learn how My Work Calculators builds transparent 2026/27 UK payroll, tax, self-employed, pension, and statutory employment calculators from official GOV.UK sources.',
  canonicalPath: '/about/',
});

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'About Us', url: '/about/' },
        ]}
      />

      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">About {SITE_CONFIG.brandName}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Transparent UK Pay, Tax &amp; Employment Calculators
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          My Work Calculators provides free, plain-English calculation tools for UK employees,
          part-time staff, sole traders, freelancers, and employers for the 2026/27 tax year (6
          April 2026 to 5 April 2027).
        </p>
      </header>

      <div className="space-y-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8 text-sm leading-relaxed text-[#172033]">
        <section>
          <h2 className="text-xl font-bold text-[#172033]">Our Calculation Principles</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[#475569]">
            <li>
              <strong className="text-[#172033]">Official source tracking:</strong> Every tax band,
              National Insurance threshold, student loan trigger, pension tier, and statutory rate
              is checked against published HMRC, GOV.UK, Teachers’ Pensions, or NHSBSA guidance
              before being added to our 2026/27 configuration.
            </li>
            <li>
              <strong className="text-[#172033]">Unverified data is never guessed:</strong> Where an
              official 2026/27 rate or local allowance varies or has not been published in full
              (for example, regional NHS High Cost Area Supplement scales or contractual company
              schemes), our tools flag the exclusion rather than estimating silently.
            </li>
            <li>
              <strong className="text-[#172033]">Regional precision:</strong> Scottish Income Tax
              rates (S-prefix codes) are kept strictly separate from England, Wales, and Northern
              Ireland bands, while Class 1 employee NI and Class 4 self-employed NI are never
              confused.
            </li>
            <li>
              <strong className="text-[#172033]">Decimal-safe arithmetic:</strong> Calculations run
              in integer pence using Decimal.js with explicit half-up rounding policies documented on
              every calculator page.
            </li>
          </ul>
        </section>

        <section className="border-t border-[#E2E8F0] pt-6">
          <h2 className="text-xl font-bold text-[#172033]">Independent &amp; Informational</h2>
          <p className="mt-2 text-[#475569]">
            My Work Calculators is an independent informational resource and is not affiliated with
            or endorsed by HM Revenue &amp; Customs (HMRC), the UK Government, or the NHS. Outputs
            are estimates for general guidance and should be cross-checked against official
            payslips, HMRC portals, or qualified professional advice for formal filings.
          </p>
          <p className="mt-3 text-xs text-[#475569]">
            Owner / Publisher Note: Operator entity details and registered contact details should
            be added by the site owner prior to commercial deployment.
          </p>
        </section>

        <div className="flex flex-wrap gap-4 border-t border-[#E2E8F0] pt-6">
          <Link
            href="/calculators/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#172033] hover:bg-[#EAB308]"
          >
            <span>Explore All Calculators</span>
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link
            href="/disclaimer/"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#172033] hover:bg-[#F4F7FA]"
          >
            Read Full Disclaimer
          </Link>
        </div>
      </div>
    </main>
  );
}
