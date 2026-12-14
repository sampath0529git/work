'use client';

import { useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface CollapsibleIntroProps {
  children: React.ReactNode;
  className?: string;
}

export function CollapsibleIntro({ children, className = '' }: CollapsibleIntroProps) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  return (
    <div className={className}>
      <div
        id={contentId}
        className={
          expanded
            ? 'space-y-3'
            : '[&>*:first-child]:line-clamp-2 [&>*:not(:first-child)]:hidden'
        }
      >
        {children}
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((prev) => !prev)}
        className="mt-2.5 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white/90 px-3.5 py-2 text-xs font-semibold text-[#005EB8] shadow-xs transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
      >
        <span>{expanded ? 'Read less' : 'Read more'}</span>
        {expanded ? (
          <ChevronUp aria-hidden="true" className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0" />
        )}
      </button>
    </div>
  );
}
