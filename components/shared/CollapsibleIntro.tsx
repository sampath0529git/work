'use client';

import { Children, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface CollapsibleIntroProps {
  children: React.ReactNode;
  className?: string;
}

const emptySubscribe = () => () => {};

function getSupportsUntilFound() {
  return typeof HTMLElement !== 'undefined' && 'onbeforematch' in HTMLElement.prototype;
}

export function CollapsibleIntro({ children, className = '' }: CollapsibleIntroProps) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  const restRef = useRef<HTMLDivElement>(null);
  const supportsUntilFound = useSyncExternalStore(
    emptySubscribe,
    getSupportsUntilFound,
    () => false,
  );

  const childArray = Children.toArray(children);
  const leadChild = childArray[0] ?? null;
  const restChildren = childArray.slice(1);
  const hasExtraChildren = restChildren.length > 0;

  useEffect(() => {
    const el = restRef.current;
    if (!el || !hasExtraChildren || !supportsUntilFound) return;

    if (!expanded) {
      el.setAttribute('hidden', 'until-found');
    } else {
      el.removeAttribute('hidden');
    }

    const handleBeforeMatch = () => {
      setExpanded(true);
    };

    el.addEventListener('beforematch', handleBeforeMatch);
    return () => {
      el.removeEventListener('beforematch', handleBeforeMatch);
    };
  }, [expanded, hasExtraChildren, supportsUntilFound]);

  return (
    <div className={className}>
      <div id={contentId}>
        {leadChild ? (
          <div
            className={
              expanded
                ? ''
                : hasExtraChildren
                  ? '[&>*]:line-clamp-3 sm:[&>*]:line-clamp-none'
                  : '[&>*]:line-clamp-2'
            }
          >
            {leadChild}
          </div>
        ) : null}

        {hasExtraChildren ? (
          <div
            className={
              expanded
                ? 'mt-3 grid grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none'
                : 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none'
            }
          >
            <div
              ref={restRef}
              inert={!expanded && !supportsUntilFound ? true : undefined}
              className="min-h-0 space-y-3 overflow-hidden"
            >
              {restChildren}
            </div>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={contentId}
        aria-label={
          expanded
            ? 'Read less of the calculator introduction'
            : 'Read more about this calculator'
        }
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
