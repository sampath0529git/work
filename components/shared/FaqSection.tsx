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
      className="overflow-hidden rounded-xl border border-[#E2E8F0]/90 bg-white/80 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]"
    >
      {includeSchema && <JsonLd data={buildFaqSchema(faqs)} />}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0]/80 bg-[#F8FAFC]/75 px-6 py-5 backdrop-blur-sm sm:px-8 sm:py-6">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#007958]">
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

        <p className="font-mono text-xs font-medium tabular-nums text-[#475569]">
          2026/27 Guide · {faqs.length} {faqs.length === 1 ? 'question' : 'questions'}
        </p>
      </div>

      <div className="divide-y divide-[#E2E8F0]">
        {faqs.map((faq, index) => (
          <details
            key={faq.question}
            open={index === 0}
            className="group transition-colors open:bg-[#F8FAFC]/80"
          >
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-left marker:hidden transition-colors hover:bg-[#F4F7FA]/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#005EB8] sm:px-8 sm:py-4.5">
              <div className="flex min-w-0 items-baseline gap-3.5">
                <span className="w-6 shrink-0 font-mono text-xs font-bold tabular-nums text-[#475569] transition-colors group-open:text-[#006B4E]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="text-sm font-semibold leading-snug text-[#172033] transition-colors group-hover:text-[#005EB8] group-open:text-[#006B4E] sm:text-base">
                  {faq.question}
                </span>
              </div>

              <ChevronDown
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-[#475569] transition-transform duration-150 group-hover:text-[#005EB8] group-open:rotate-180 group-open:text-[#007958] motion-reduce:transition-none"
              />
            </summary>

            <div className="px-6 pb-5 pt-0.5 sm:px-8 sm:pb-6 sm:pl-[4.375rem]">
              <p className="max-w-3xl text-sm leading-relaxed text-[#475569]">{faq.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
