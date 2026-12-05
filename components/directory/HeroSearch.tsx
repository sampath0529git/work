'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { CATEGORIES } from '@/data/routes';
import { searchCalculators } from '@/lib/search/calculators';

export function HeroSearch() {
  const router = useRouter();
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return searchCalculators({ query }).slice(0, 6);
  }, [query]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    setIsDropdownOpen(false);
    if (trimmed) {
      router.push(`/calculators/?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/calculators/');
    }
  }

  return (
    <div ref={wrapperRef} className="relative mx-auto mt-7 max-w-2xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        className="flex items-center rounded-full border border-white/75 bg-white/90 p-1.5 backdrop-blur-xl shadow-[0_20px_48px_-16px_rgba(0,30,22,0.45),inset_0_1px_0_0_rgba(255,255,255,0.95)] focus-within:ring-2 focus-within:ring-[#FACC15]"
      >
        <label htmlFor={inputId} className="sr-only">
          What UK calculator are you looking for?
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsDropdownOpen(true);
          }}
          onFocus={() => setIsDropdownOpen(true)}
          placeholder="What calculator are you looking for? (e.g. take home pay, VAT, pension)"
          className="h-11 min-w-0 flex-1 rounded-full bg-transparent pl-5 pr-3 text-sm text-[#172033] placeholder:text-[#475569] focus:outline-none sm:text-base"
        />
        <button
          type="submit"
          aria-label="Search calculators"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FACC15] text-[#172033] shadow-sm hover:bg-[#EAB308] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
        >
          <Search aria-hidden="true" className="h-5 w-5" />
        </button>
      </form>

      {isDropdownOpen && query.trim().length > 0 && (
        <div className="absolute inset-x-0 z-30 mt-2 rounded-2xl border border-white/80 bg-white/92 p-2 text-left text-[#172033] ring-1 ring-[#E2E8F0]/80 backdrop-blur-xl shadow-[0_24px_48px_-16px_rgba(23,32,51,0.22)]">
          {matches.length > 0 ? (
            <ul className="divide-y divide-[#E2E8F0]">
              {matches.map((calc) => (
                <li key={calc.id}>
                  <Link
                    href={calc.url}
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#172033]">{calc.name}</p>
                      <p className="truncate text-xs text-[#475569]">
                        {CATEGORIES.find((c) => c.slug === calc.primaryCategory)?.shortName}
                      </p>
                    </div>
                    <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#005EB8]" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-sm text-[#475569]">
              No calculators matching &ldquo;{query.trim()}&rdquo;.
            </p>
          )}
          <div className="mt-1 border-t border-[#E2E8F0] pt-1">
            <Link
              href={`/calculators/?q=${encodeURIComponent(query.trim())}`}
              onClick={() => setIsDropdownOpen(false)}
              className="flex min-h-[44px] items-center justify-between rounded-xl px-4 py-2 text-xs font-semibold text-[#005EB8] hover:bg-[#F4F7FA]"
            >
              <span>View all matching tools</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
