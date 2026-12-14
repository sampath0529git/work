import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getPublicSiteEnv } from '@/lib/config/analytics';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ContactFormClient } from '@/components/legal/ContactFormClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact My Work Calculators | Feedback & Rate Updates',
  description:
    'Report a calculation issue, suggest a 2026/27 UK tax rate update, or raise an accessibility enquiry with My Work Calculators.',
  canonicalPath: '/contact/',
});

export default function ContactPage() {
  const { contactEmail } = getPublicSiteEnv();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Contact', url: '/contact/' },
        ]}
      />

      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">Get in Touch</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          Contact My Work Calculators
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          Spotted an edge case, an updated HMRC circular, or an accessibility barrier? Share
          details below. Note that My Work Calculators does not provide individual personal tax or
          financial advice.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <ContactFormClient contactEmail={contactEmail} />
        </div>

        <aside className="min-w-0 space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">Publisher Contact Channel</h2>
          {contactEmail ? (
            <p>
              Direct email:{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-[#005EB8] hover:underline"
              >
                {contactEmail}
              </a>
            </p>
          ) : (
            <p>
              No live email address is published in this preview (`NEXT_PUBLIC_CONTACT_EMAIL` is
              not set). Before going live on{' '}
              <span className="font-medium text-[#172033]">myworkcalculators.co.uk</span>, the site
              owner must supply a monitored editorial/support email address.
            </p>
          )}
          <div className="border-t border-[#E2E8F0] pt-4 text-xs">
            <p className="font-semibold text-[#172033]">Please do not send sensitive data</p>
            <p className="mt-1">
              Never include your National Insurance number, UTR, bank details, or full payslips in
              support messages.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
