'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
import { CATEGORIES, type CategorySlug } from '@/data/routes';

const NAV_LINKS: Array<{ label: string; href: string }> = [
  { label: 'Salary & Pay', href: '/salary-pay-calculators/' },
  { label: 'Tax & NI', href: '/tax-calculators/' },
  { label: 'Pensions', href: '/pension-calculators/' },
  { label: 'Employment', href: '/employment-calculators/' },
  { label: 'Self-Employed', href: '/self-employment-calculators/' },
];

interface HeaderSearchAndNavProps {
  onMobileMenuOpenChange?: (open: boolean) => void;
}

export function HeaderSearchAndNav({ onMobileMenuOpenChange }: HeaderSearchAndNavProps) {
  const router = useRouter();
  const searchInputId = useId();
  const [query, setQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  function updateMobileMenuOpen(next: boolean) {
    setIsMobileMenuOpen(next);
    onMobileMenuOpenChange?.(next);
  }

  function handleMobileSearch(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    updateMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/calculators/?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/calculators/');
    }
  }

  return (
    <>
      {/* Zone 2: Desktop Navigation Links */}
      <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
        {NAV_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-white/95 hover:text-[#FACC15] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FACC15] rounded-sm"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Zone 3: Primary CTA Action (Blog) + Mobile Menu Trigger */}
      <div className="flex items-center gap-2.5 shrink-0">
        <Link
          href="/calculators/"
          aria-label="Search all calculators"
          className="hidden sm:inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-md border border-white/25 bg-white/15 backdrop-blur-md text-white hover:bg-white/25 transition-colors focus-visible:outline-2 focus-visible:outline-[#FACC15]"
        >
          <Search aria-hidden="true" className="h-4 w-4" />
        </Link>

        <Link
          href="/blog/"
          className="inline-flex min-h-[40px] items-center justify-center rounded-md bg-[#FACC15] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#172033] shadow-[0_4px_14px_-4px_rgba(250,204,21,0.5)] hover:bg-[#EAB308] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Blog
        </Link>

        <button
          type="button"
          onClick={() => updateMobileMenuOpen(!isMobileMenuOpen)}
          aria-expanded={isMobileMenuOpen}
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 bg-white/15 backdrop-blur-md text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-[#FACC15] lg:hidden"
        >
          {isMobileMenuOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Navigation & Search Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-x-0 top-[68px] z-40 max-h-[calc(100vh-68px)] overflow-y-auto border-b border-white/70 bg-white/92 px-4 py-5 text-[#172033] shadow-xl backdrop-blur-xl lg:hidden">
          <div className="mx-auto max-w-6xl space-y-5">
            <form onSubmit={handleMobileSearch} role="search">
              <label htmlFor={`${searchInputId}-mobile`} className="sr-only">
                Search UK calculators
              </label>
              <div className="flex gap-2">
                <input
                  id={`${searchInputId}-mobile`}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search calculators..."
                  className="h-11 flex-1 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] px-3 text-sm text-[#172033] placeholder:text-[#475569] focus:border-[#007958] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-[#007958] px-4 text-sm font-semibold text-white hover:bg-[#006348] whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </div>
            </form>

            <nav aria-label="Mobile navigation" className="grid gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => updateMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium text-[#172033] hover:bg-[#F4F7FA] hover:text-[#007958]"
                >
                  <span>{item.label}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 text-[#475569]" />
                </Link>
              ))}
              <Link
                href="/calculators/"
                onClick={() => updateMobileMenuOpen(false)}
                className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#007958] px-4 text-sm font-semibold text-white hover:bg-[#006348]"
              >
                Browse All Calculators
              </Link>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

export function getCategoryLabel(slug: CategorySlug): string {
  return CATEGORIES.find((cat) => cat.slug === slug)?.name ?? slug;
}
