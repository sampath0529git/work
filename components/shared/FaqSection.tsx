import { JsonLd } from '@/components/seo/JsonLd';
import { buildFaqSchema, type FaqItem } from '@/lib/seo/schema';

interface FaqSectionProps {
  title?: string;
  faqs: FaqItem[];
  includeSchema?: boolean;
}

export function FaqSection({
  title = 'Frequently Asked Questions',
  faqs,
  includeSchema = true,
}: FaqSectionProps) {
  if (faqs.length === 0) return null;

  return (
    <section aria-labelledby="faq-heading" className="border-t border-[#E2E8F0] pt-8">
      {includeSchema && <JsonLd data={buildFaqSchema(faqs)} />}
      <h2 id="faq-heading" className="text-xl font-bold tracking-tight text-[#172033] sm:text-2xl">
        {title}
      </h2>
      <div className="mt-5 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
        {faqs.map((faq) => (
          <div key={faq.question} className="p-5 sm:p-6">
            <h3 className="text-base font-semibold text-[#172033]">{faq.question}</h3>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">{faq.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
