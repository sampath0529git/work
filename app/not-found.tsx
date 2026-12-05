import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CALCULATORS } from '@/data/routes';

export default function NotFound() {
  const popular = CALCULATORS.filter((c) => c.popular).slice(0, 4);

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-8 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-10">
        <p className="font-mono text-sm font-semibold text-[#006B4E]">404 · Page Not Found</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033]">
          We Couldn&rsquo;t Find That Page
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          The URL you requested may have moved or been mistyped. Explore all 2026/27 UK salary,
          tax, pension, and employment calculators below.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#172033] hover:bg-[#EAB308]"
          >
            Go to Homepage
          </Link>
          <Link
            href="/calculators/"
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#005EB8] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#004A94]"
          >
            Browse All Calculators
          </Link>
          <Link
            href="/blog/"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#E2E8F0]/90 bg-white/80 px-5 py-2.5 text-sm font-semibold text-[#172033] backdrop-blur-sm hover:bg-white"
          >
            Read UK Guides
          </Link>
        </div>

        <div className="mt-8 border-t border-[#E2E8F0] pt-6">
          <h2 className="text-sm font-bold text-[#172033]">Popular UK Calculators</h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {popular.map((calc) => (
              <li key={calc.id}>
                <Link
                  href={calc.url}
                  className="flex min-h-[44px] items-center justify-between rounded-lg border border-white/80 bg-[#F4F7FA]/75 px-4 py-2 text-sm font-medium text-[#172033] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm hover:border-[#007958]/50 hover:bg-white hover:text-[#005EB8]"
                >
                  <span className="truncate">{calc.name}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#475569]" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
