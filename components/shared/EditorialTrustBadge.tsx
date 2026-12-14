import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { EDITORIAL_REVIEW_PROFILE } from '@/data/editorial';

interface EditorialTrustBadgeProps {
  lastReviewed?: string;
  sourceLabel?: string;
  className?: string;
}

export function EditorialTrustBadge({
  lastReviewed = EDITORIAL_REVIEW_PROFILE.lastVerifiedDisplay,
  sourceLabel = 'Checked against HMRC & GOV.UK 2026/27',
  className = '',
}: EditorialTrustBadgeProps) {
  return (
    <div
      className={`mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#475569] ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 font-semibold text-[#006B4E]">
        <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        <span>{sourceLabel}</span>
      </span>
      <span aria-hidden="true" className="text-[#94A3B8]">
        ·
      </span>
      <span>
        Reviewed by{' '}
        <Link
          href={EDITORIAL_REVIEW_PROFILE.standardsUrl}
          className="font-medium text-[#172033] hover:text-[#005EB8] hover:underline underline-offset-2"
        >
          UK Payroll &amp; Tax Editorial Team
        </Link>
      </span>
      <span aria-hidden="true" className="text-[#94A3B8]">
        ·
      </span>
      <span>Updated {lastReviewed}</span>
      <span aria-hidden="true" className="text-[#94A3B8]">
        ·
      </span>
      <Link
        href={EDITORIAL_REVIEW_PROFILE.methodologyUrl}
        className="font-medium text-[#005EB8] hover:underline underline-offset-2"
      >
        Verification standards
      </Link>
    </div>
  );
}
