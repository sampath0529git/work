import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ExternalLink, FileCheck2, ShieldCheck } from 'lucide-react';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { buildAboutPageSchema, buildOrganizationSchema } from '@/lib/seo/schema';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/data/routes';
import { EDITORIAL_REVIEW_PROFILE, PRIMARY_UK_AUTHORITIES } from '@/data/editorial';

export const metadata: Metadata = buildPageMetadata({
  title: 'About My Work Calculators | UK Tax & Payroll Standards',
  description:
    'Learn how My Work Calculators builds and verifies 2026/27 UK payroll, tax, self-employed, pension, and statutory employment calculators from GOV.UK and HMRC.',
  canonicalPath: '/about/',
});

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <JsonLd data={[buildAboutPageSchema(), buildOrganizationSchema()]} />

      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'About Us', url: '/about/' },
        ]}
      />

      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">
          About {SITE_CONFIG.brandName} · Updated {EDITORIAL_REVIEW_PROFILE.lastVerifiedDisplay}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Transparent UK Pay, Tax &amp; Employment Calculators
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          My Work Calculators provides free, plain-English calculation tools and UK payroll guides
          for employees, part-time staff, sole traders, freelancers, contractors, and employers for
          the {EDITORIAL_REVIEW_PROFILE.verifiedForTaxYear} tax year (
          {EDITORIAL_REVIEW_PROFILE.taxYearWindow}).
        </p>
      </header>

      <div className="space-y-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8 text-sm leading-relaxed text-[#172033]">
        <section id="editorial-standards" className="scroll-mt-24">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#006B4E]">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
            <span>Editorial Standards &amp; Governance</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[#172033]">
            Who Maintains &amp; Reviews Our Calculations
          </h2>
          <p className="mt-2 text-[#475569]">
            All calculator specifications, statutory tables, worked examples, and guides are authored
            by the <strong className="text-[#172033]">{EDITORIAL_REVIEW_PROFILE.editorialUnitName}</strong>{' '}
            and audited prior to publication by our{' '}
            <strong className="text-[#172033]">{EDITORIAL_REVIEW_PROFILE.verificationDeskName}</strong>.
            Every page displays explicit assumptions, tax-year dates, and direct links to the
            underlying UK Government publications so readers can verify every threshold independently.
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-[#475569]">
            <li>
              <strong className="text-[#172033]">Official source tracking:</strong> Every Income Tax
              band, National Insurance threshold, student loan trigger, pension tier, and statutory
              payment rate is checked against published HMRC, GOV.UK, Scottish Government,
              Teachers&rsquo; Pensions, NHSBSA, or ACAS guidance before being added to our{' '}
              {EDITORIAL_REVIEW_PROFILE.verifiedForTaxYear} tax-year registry.
            </li>
            <li>
              <strong className="text-[#172033]">Unverified data is never guessed:</strong> Where an
              official 2026/27 rate or local allowance varies or has not been published in full (for
              example, regional NHS High Cost Area Supplement caps or discretionary occupational sick
              and maternity schemes), our tools flag the exclusion rather than estimating silently.
            </li>
            <li>
              <strong className="text-[#172033]">Regional &amp; NI class precision:</strong> Scottish
              Income Tax rates (S-prefix codes, 19%–48%) are kept strictly separate from England,
              Wales, and Northern Ireland bands (20%/40%/45%), while Class 1 Employee NI, Class 1
              Secondary Employer NI, and Class 4 Self-Employed NI are never confused.
            </li>
            <li>
              <strong className="text-[#172033]">No hidden financial data collection:</strong> All
              calculator inputs run client-side inside your browser—we never collect, store, or sell
              your salary, tax code, or business turnover figures.
            </li>
          </ul>
        </section>

        <section
          id="verification-methodology"
          className="scroll-mt-24 border-t border-[#E2E8F0] pt-6"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#006B4E]">
            <FileCheck2 aria-hidden="true" className="h-4 w-4" />
            <span>Calculation Engineering &amp; Verification</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[#172033]">
            How We Verify Accuracy &amp; Statutory Updates
          </h2>
          <p className="mt-2 text-[#475569]">
            {EDITORIAL_REVIEW_PROFILE.verificationMethodSummary}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-sm font-bold text-[#172033]">Review &amp; Update Schedule</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                {EDITORIAL_REVIEW_PROFILE.reviewCadence}
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="text-sm font-bold text-[#172033]">Corrections &amp; Rate Circulars</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                {EDITORIAL_REVIEW_PROFILE.correctionsPolicySummary}
              </p>
            </div>
          </div>
        </section>

        <section className="border-t border-[#E2E8F0] pt-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Primary UK Government &amp; Statutory Sources Checked
          </h2>
          <p className="mt-2 text-xs text-[#475569]">
            Every calculation engine and guide cross-references the official statutory sources below:
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {PRIMARY_UK_AUTHORITIES.map((auth) => (
              <li
                key={auth.url}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
              >
                <a
                  href={auth.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#005EB8] hover:underline underline-offset-4"
                >
                  <span>{auth.name}</span>
                  <ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0" />
                </a>
                <p className="mt-1 text-xs text-[#475569]">{auth.scope}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-[#E2E8F0] pt-6">
          <h2 className="text-xl font-bold text-[#172033]">Independent &amp; Informational</h2>
          <p className="mt-2 text-[#475569]">
            My Work Calculators is an independent informational resource and is not affiliated with
            or endorsed by HM Revenue &amp; Customs (HMRC), the UK Government, the Scottish
            Government, ACAS, or the NHS. Outputs are estimates for general guidance and should be
            cross-checked against official payslips, HMRC Personal Tax Accounts, or qualified
            professional advice for formal filings.
          </p>
          <p className="mt-3 text-xs text-[#475569]">
            Editorial &amp; Rate Governance: Thresholds and statutory formulas are maintained by
            the My Work Calculators editorial team and cross-checked against HMRC and GOV.UK
            publications. For corrections or statutory update enquiries, please reach us via our{' '}
            <Link href="/contact/" className="font-medium text-[#005EB8] hover:underline">
              Contact page
            </Link>
            .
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
