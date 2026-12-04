import { ChevronDown, HelpCircle } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildFaqSchema, type FaqItem } from '@/lib/seo/schema';

interface FaqSectionProps {
  title?: string;
  subtitle?: string;
  faqs: FaqItem[];
  includeSchema?: boolean;
}

export function FaqSection({
  title = 'Frequently Asked Questions',
  subtitle = 'Clear, verified answers for UK employees, self-employed workers, and employers.',
  faqs,
  includeSchema = true,
}: FaqSectionProps) {
  if (faqs.length === 0) return null;

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8"
    >
      {includeSchema && <JsonLd data={buildFaqSchema(faqs)} />}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#007958]">
            <HelpCircle aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <h2
              id="faq-heading"
              className="text-xl font-bold tracking-tight text-[#172033] sm:text-2xl"
            >
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>
          </div>
        </div>

        <span className="inline-flex items-center rounded-full bg-[#F4F7FA] px-3 py-1 font-mono text-xs font-semibold tabular-nums text-[#475569]">
          {faqs.length} {faqs.length === 1 ? 'question' : 'questions'}
        </span>
      </div>

      <div className="mt-6 space-y-3">
        {faqs.map((faq, index) => (
          <details
            key={faq.question}
            open={index === 0}
            className="group overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] transition-all duration-200 hover:border-[#007958]/50 open:border-[#007958]/60 open:bg-white open:shadow-sm"
          >
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-left marker:hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#005EB8] sm:px-5 sm:py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F7] font-mono text-xs font-bold tabular-nums text-[#475569] transition-colors group-open:bg-[#ECFDF5] group-open:text-[#006B4E]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="text-sm font-semibold leading-snug text-[#172033] transition-colors group-hover:text-[#005EB8] sm:text-base">
                  {faq.question}
                </span>
              </div>

              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#475569] ring-1 ring-[#E2E8F0] transition-all duration-200 group-hover:bg-[#ECFDF5] group-hover:text-[#007958] group-hover:ring-[#007958]/30 group-open:bg-[#007958] group-open:text-white group-open:ring-[#007958]"
              >
                <ChevronDown className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" />
              </span>
            </summary>

            <div className="border-t border-[#E2E8F0]/80 px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5 sm:pl-[3.75rem]">
              <p className="max-w-3xl text-sm leading-relaxed text-[#475569]">{faq.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
