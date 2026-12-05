'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SITE_CONFIG } from '@/data/routes';
import { HeaderSearchAndNav } from './HeaderSearch';

export function SiteHeader() {
  const pathname = usePathname();
  const [scrollState, setScrollState] = useState<{
    hidden: boolean;
    scrolled: boolean;
    pathname: string;
  }>({
    hidden: false,
    scrolled: false,
    pathname,
  });
  const [menuState, setMenuState] = useState<{ open: boolean; pathname: string }>({
    open: false,
    pathname,
  });

  const isMobileMenuOpen = menuState.pathname === pathname && menuState.open;
  const isScrolled = scrollState.pathname === pathname && scrollState.scrolled;
  const isHidden =
    !isMobileMenuOpen && scrollState.pathname === pathname && scrollState.hidden;

  useEffect(() => {
    let lastScrollY = Math.max(0, window.scrollY);
    let rafId: number | null = null;

    const updateOnScroll = () => {
      rafId = null;
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollY;
      const scrolled = currentY > 16;

      if (currentY <= 24) {
        lastScrollY = currentY;
        setScrollState((prev) =>
          prev.hidden === false && prev.scrolled === scrolled && prev.pathname === pathname
            ? prev
            : { hidden: false, scrolled, pathname },
        );
        return;
      }

      if (Math.abs(delta) < 8) {
        setScrollState((prev) =>
          prev.scrolled === scrolled && prev.pathname === pathname
            ? prev
            : {
                hidden: prev.pathname === pathname ? prev.hidden : false,
                scrolled,
                pathname,
              },
        );
        return;
      }

      const nextHidden = delta > 0 && currentY > 88;
      lastScrollY = currentY;
      setScrollState((prev) =>
        prev.hidden === nextHidden && prev.scrolled === scrolled && prev.pathname === pathname
          ? prev
          : { hidden: nextHidden, scrolled, pathname },
      );
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateOnScroll);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [pathname]);

  return (
    <header
      onFocusCapture={() =>
        setScrollState((prev) =>
          prev.hidden === false && prev.pathname === pathname
            ? prev
            : { hidden: false, scrolled: prev.pathname === pathname ? prev.scrolled : false, pathname },
        )
      }
      className={`sticky top-0 z-30 border-b border-white/20 text-white backdrop-blur-xl transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none will-change-transform ${
        isScrolled
          ? 'bg-[#006B4E]/90 shadow-[0_12px_32px_-12px_rgba(0,45,33,0.48)]'
          : 'bg-[#006B4E]/85 shadow-[0_8px_28px_-12px_rgba(0,45,33,0.4)]'
      } ${
        isMobileMenuOpen
          ? 'translate-none'
          : isHidden
            ? '-translate-y-full pointer-events-none'
            : 'translate-y-0'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FACC15] rounded-sm"
        >
          {SITE_CONFIG.brandName}
        </Link>

        {/* Zone 2 & Zone 3 */}
        <HeaderSearchAndNav
          onMobileMenuOpenChange={(open) => setMenuState({ open, pathname })}
        />
      </div>
    </header>
  );
}
