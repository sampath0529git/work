import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getPublicSiteEnv } from '@/lib/config/analytics';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SITE_CONFIG } from '@/data/routes';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy | My Work Calculators',
  description:
    'Read how My Work Calculators handles browser-side calculator inputs, optional consent-based analytics, and UK GDPR privacy rights.',
  canonicalPath: '/privacy-policy/',
});

export default function PrivacyPolicyPage() {
  const { contactEmail } = getPublicSiteEnv();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Privacy Policy', url: '/privacy-policy/' },
        ]}
      />

      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">Last updated: 2 December 2026</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          This policy explains how {SITE_CONFIG.brandName} ({SITE_CONFIG.domain}) handles
          information when you use our UK calculators and guides.
        </p>
      </header>

      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8 text-sm leading-relaxed text-[#172033]">
        <section>
          <h2 className="text-lg font-bold text-[#172033]">1. Calculator Inputs Stay in Your Browser</h2>
          <p className="mt-2 text-[#475569]">
            All salary, tax code, self-employment profit, pension, and statutory pay calculations
            run directly inside your web browser. We do not collect, store, or transmit your entered
            earnings or personal financial figures to any server or database.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">2. Optional Analytics &amp; Advertising</h2>
          <p className="mt-2 text-[#475569]">
            Where analytics (such as Google Analytics 4) or advertising (such as Google AdSense) are
            enabled by the site owner via environment configuration, scripts only load after you
            explicitly choose &ldquo;Accept analytics&rdquo; in our consent banner. If you decline
            or if no tracking IDs are configured, no analytics or advertising cookies are placed.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">3. Server Logs &amp; Security</h2>
          <p className="mt-2 text-[#475569]">
            Like most websites, our hosting provider may process standard technical request logs
            (such as IP address, browser user agent, and requested URL) briefly for security,
            uptime, and abuse prevention under legitimate interests.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#172033]">4. Your UK GDPR Rights &amp; Data Controller</h2>
          <p className="mt-2 text-[#475569]">
            Under UK GDPR, you have rights of access, correction, erasure, restriction, and
            objection regarding any personal data held about you, as well as the right to lodge a
            complaint with the Information Commissioner&rsquo;s Office (ICO).
          </p>
          <p className="mt-2 text-[#475569]">
            {contactEmail ? (
              <>
                Privacy enquiries may be sent to{' '}
                <a href={`mailto:${contactEmail}`} className="text-[#005EB8] hover:underline">
                  {contactEmail}
                </a>
                .
              </>
            ) : (
              <>
                Owner-supplied note: The site owner must add their legal Data Controller name and
                monitored privacy contact address before commercial launch. See our{' '}
                <Link href="/contact/" className="text-[#005EB8] hover:underline">
                  Contact page
                </Link>
                .
              </>
            )}
          </p>
        </section>
      </div>
    </main>
  );
}
