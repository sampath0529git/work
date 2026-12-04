import Link from 'next/link';
import { ArrowRight, ExternalLink } from 'lucide-react';
import {
  getCalculatorById,
  getCategoryBySlug,
  type CalculatorDefinition,
} from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import type { FaqItem } from '@/lib/seo/schema';
import { buildWebApplicationSchema } from '@/lib/seo/schema';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { FaqSection } from '@/components/shared/FaqSection';

export interface WorkedExampleData {
  title: string;
  scenario: string;
  rows: Array<{ label: string; value: string }>;
  conclusion: string;
}

export interface ExtraEditorialSection {
  heading: string;
  paragraphs: string[];
}

export interface OfficialSourceLink {
  label: string;
  url: string;
}

export interface CalculatorContentSpec {
  id: string;
  intro: string;
  assumptions: string[];
  methodology: string;
  roundingPolicy: string;
  extraSections: ExtraEditorialSection[];
  faqs: FaqItem[];
  officialSources: OfficialSourceLink[];
  workedExample: WorkedExampleData;
}

interface CalculatorPageLayoutProps {
  calculatorId: string;
  content: CalculatorContentSpec;
  children: React.ReactNode;
}

export function CalculatorPageLayout({
  calculatorId,
  content,
  children,
}: CalculatorPageLayoutProps) {
  const calc = getCalculatorById(calculatorId);
  const kw = KEYWORD_MAP[calculatorId];
  const primaryCat = calc ? getCategoryBySlug(calc.primaryCategory) : undefined;

  if (!calc || !kw || !primaryCat) {
    return null;
  }

  const relatedCalculators = calc.relatedIds
    .map((id) => getCalculatorById(id))
    .filter((item): item is CalculatorDefinition => Boolean(item));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <JsonLd
        data={buildWebApplicationSchema({
          name: calc.name,
          description: kw.metaDescription,
          url: calc.url,
        })}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Calculators', url: '/calculators/' },
          { name: primaryCat.name, url: primaryCat.url },
          { name: calc.name, url: calc.url },
        ]}
      />

      {/* Header */}
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#006B4E]">
          {primaryCat.name} · 2026/27 UK Tax Year (6 April 2026 – 5 April 2027)
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
          {kw.h1}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#475569]">
          {content.intro}
        </p>
      </header>

      {/* Interactive Calculator (Form first on mobile, side-by-side on desktop) */}
      <div className="mb-12">{children}</div>

      {/* Engine-Generated Worked Example & Methodology */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="worked-example-heading"
          className="rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-6"
        >
          <p className="text-xs font-semibold text-[#006B4E]">Live Engine Worked Example</p>
          <h2 id="worked-example-heading" className="mt-1 text-xl font-bold text-[#172033]">
            {content.workedExample.title}
          </h2>
          <p className="mt-2 text-sm text-[#475569]">{content.workedExample.scenario}</p>

          <dl className="mt-5 divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
            {content.workedExample.rows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <dt className="text-[#475569]">{row.label}</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#172033]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm leading-relaxed text-[#172033]">
            {content.workedExample.conclusion}
          </p>
        </section>

        <section
          aria-labelledby="methodology-heading"
          className="rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-6"
        >
          <p className="text-xs font-semibold text-[#006B4E]">Assumptions &amp; Rounding</p>
          <h2 id="methodology-heading" className="mt-1 text-xl font-bold text-[#172033]">
            Calculation Methodology
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#172033]">{content.methodology}</p>

          <h3 className="mt-5 text-sm font-semibold text-[#172033]">Key Assumptions</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#475569]">
            {content.assumptions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <p className="mt-4 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
            <strong className="text-[#172033]">Rounding policy:</strong> {content.roundingPolicy}
          </p>
        </section>
      </div>

      {/* Extra SEO / Question-Focused Sections */}
      {content.extraSections.length > 0 && (
        <div className="mt-10 space-y-6">
          {content.extraSections.map((sec) => (
            <section
              key={sec.heading}
              className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8"
            >
              <h2 className="text-xl font-bold text-[#172033]">{sec.heading}</h2>
              <div className="mt-3 max-w-4xl space-y-3 text-sm leading-relaxed text-[#172033]">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* FAQs */}
      <div className="mt-12">
        <FaqSection faqs={content.faqs} />
      </div>

      {/* Related Calculators & Official Sources */}
      <div className="mt-12 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <section aria-labelledby="related-heading" className="lg:col-span-7">
          <h2 id="related-heading" className="text-xl font-bold text-[#172033]">
            Related UK Calculators
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {relatedCalculators.map((rel) => (
              <Link
                key={rel.id}
                href={rel.url}
                className="group flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#007958]/60 hover:shadow-sm active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#172033] transition-colors group-hover:text-[#005EB8]">
                    {rel.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#475569]">{rel.summary}</p>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#475569] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[#005EB8]"
                />
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="sources-heading" className="lg:col-span-5">
          <h2 id="sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Sources (2026/27)
          </h2>
          <ul className="mt-4 space-y-2.5 rounded-xl border border-[#E2E8F0] bg-white p-5">
            {content.officialSources.map((src) => (
              <li key={src.url}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[#005EB8] hover:underline underline-offset-4"
                >
                  <span>{src.label}</span>
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Standard Disclaimer */}
      <aside
        aria-label="Calculator disclaimer"
        className="mt-10 rounded-xl border border-[#E2E8F0] bg-white p-5 text-xs leading-relaxed text-[#475569]"
      >
        <p>
          <strong className="text-[#172033]">Estimate Disclaimer:</strong> These calculators provide
          estimates for general information purposes only. Results may differ from actual payroll
          calculations, HMRC assessments or individual circumstances. They are not a substitute for
          professional tax, financial or legal advice.
        </p>
      </aside>
    </main>
  );
}
