import { ChevronDown, HelpCircle } from 'lucide-react';
import type { FaqEntry } from '@/lib/seo';

export const TAKE_HOME_FAQS: readonly FaqEntry[] = [
  {
    question: 'How to calculate take home pay?',
    answer:
      'Start with your gross annual salary and subtract any salary sacrifice or net-pay pension contributions to find your taxable pay. Next, deduct your £12,570 tax-free Personal Allowance (on tax code 1257L) and apply the 2026/27 Income Tax bands for England, Wales and Northern Ireland or Scotland. Finally, subtract Class 1 Employee National Insurance and any student loan repayments to reach your net annual and monthly take-home pay.',
  },
  {
    question: 'How do I calculate take home pay?',
    answer:
      'Enter your gross salary, pay frequency, UK tax region, tax code, pension scheme and student loan plan into the calculator above. If working it out manually for 2026/27, take your annual gross pay, deduct pension contributions and the £12,570 Personal Allowance, apply Income Tax across each band, then deduct 8% National Insurance between £12,570 and £50,270 plus 2% above £50,270 alongside any student loan deductions.',
  },
  {
    question: 'How to calculate pay after taxes?',
    answer:
      'To calculate pay after taxes in 2026/27, take your gross salary and deduct your Personal Allowance (£12,570, tapering by £1 for every £2 earned above £100,000). Charge 20% Income Tax from £12,571 to £50,270, 40% from £50,271 to £125,140, and 45% above £125,140 in England, Wales and Northern Ireland (or Scottish bands from 19% to 48%). Then deduct Employee National Insurance at 8% from £12,570 to £50,270 and 2% on earnings above.',
  },
  {
    question: 'How can I calculate my take home pay after taxes?',
    answer:
      'You can calculate your take home pay after taxes immediately using the interactive tool above. Add your gross salary, hourly rate or monthly wage, choose England/Wales/NI or Scotland, select your workplace pension type (Salary Sacrifice, Net Pay or Relief at Source) and tick any student loan plan (Plans 1, 2, 4, 5 or Postgraduate). The results breakdown displays yearly, monthly, four-weekly, weekly, daily and hourly pay automatically.',
  },
];

interface FaqSectionProps {
  faqs?: readonly FaqEntry[];
  title?: string;
  subtitle?: string;
}

export function FaqSection({
  faqs = TAKE_HOME_FAQS,
  title = 'Frequently asked questions',
  subtitle = 'Clear answers covering UK 2026/27 Income Tax, National Insurance, pensions, and payroll calculations.',
}: FaqSectionProps = {}) {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="overflow-hidden rounded-xl border border-[#E2E8F0]/90 bg-white/80 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]"
    >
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
        {faqs.map((item, index) => (
          <details
            key={item.question}
            open={index === 0}
            className="group transition-colors open:bg-[#F8FAFC]/80"
          >
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-left marker:hidden transition-colors hover:bg-[#F4F7FA]/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#005EB8] sm:px-8 sm:py-4.5">
              <div className="flex min-w-0 items-baseline gap-3.5">
                <span className="w-6 shrink-0 font-mono text-xs font-bold tabular-nums text-[#475569] transition-colors group-open:text-[#006B4E]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="text-sm font-semibold leading-snug text-[#172033] transition-colors group-hover:text-[#005EB8] group-open:text-[#006B4E] sm:text-base">
                  {item.question}
                </span>
              </div>

              <ChevronDown
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-[#475569] transition-transform duration-150 group-hover:text-[#005EB8] group-open:rotate-180 group-open:text-[#007958] motion-reduce:transition-none"
              />
            </summary>

            <div className="px-6 pb-5 pt-0.5 sm:px-8 sm:pb-6 sm:pl-[4.375rem]">
              <p className="max-w-3xl text-sm leading-relaxed text-[#475569]">{item.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
