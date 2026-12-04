import Link from 'next/link';
import { SITE_CONFIG } from '@/data/routes';
import { HeaderSearchAndNav } from './HeaderSearch';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/15 bg-[#007958] text-white">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FACC15] rounded-sm"
        >
          {SITE_CONFIG.brandName}
        </Link>

        {/* Zone 2 & Zone 3 */}
        <HeaderSearchAndNav />
      </div>
    </header>
  );
}
