import Link from 'next/link';
import { ArrowRight, CheckCircle2, FileCheck2 } from 'lucide-react';
import { EDITORIAL_REVIEW_PROFILE } from '@/data/editorial';

interface EditorialReviewCardProps {
  lastReviewed?: string;
  subjectLabel?: string;
  className?: string;
}

export function EditorialReviewCard({
  lastReviewed = EDITORIAL_REVIEW_PROFILE.lastVerifiedDisplay,
  subjectLabel = '2026/27 UK tax & statutory calculation rules',
  className = '',
}: EditorialReviewCardProps) {
  return (
    <section
      aria-label="Editorial verification and review standards"
      className={`rounded-xl border border-[#E2E8F0]/90 bg-white/85 p-4 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.08),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#006B4E]">
            <FileCheck2 aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#006B4E]">
              Editorial Review &amp; Statutory Verification · {EDITORIAL_REVIEW_PROFILE.verifiedForTaxYear}
            </p>
            <h2 className="mt-0.5 text-base font-bold text-[#172033]">
              Maintained by the {EDITORIAL_REVIEW_PROFILE.editorialUnitName}
            </h2>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#172033]">
          <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[#006B4E]" />
          <span>Verified {lastReviewed}</span>
        </span>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#475569] sm:text-sm">
        This page and its underlying {subjectLabel} are checked by our{' '}
        <strong className="font-semibold text-[#172033]">
          {EDITORIAL_REVIEW_PROFILE.verificationDeskName}
        </strong>{' '}
        against primary HMRC, GOV.UK, Scottish Government, and ACAS publications for the{' '}
        {EDITORIAL_REVIEW_PROFILE.taxYearWindow} tax year. Unverified local or discretionary
        schemes are never estimated silently.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2E8F0] pt-3 text-xs font-semibold">
        <Link
          href={EDITORIAL_REVIEW_PROFILE.methodologyUrl}
          className="inline-flex items-center gap-1 text-[#005EB8] hover:underline underline-offset-4"
        >
          <span>How we verify UK tax rates</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
        <Link
          href={EDITORIAL_REVIEW_PROFILE.correctionsUrl}
          className="text-[#005EB8] hover:underline underline-offset-4"
        >
          Report a rate update or edge case
        </Link>
        <Link
          href={EDITORIAL_REVIEW_PROFILE.disclaimerUrl}
          className="text-[#475569] hover:text-[#005EB8] hover:underline underline-offset-4"
        >
          Scope &amp; Disclaimer
        </Link>
      </div>
    </section>
  );
}
