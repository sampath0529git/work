import type { FaqEntry } from '@/lib/seo';

export const TAKE_HOME_FAQS: readonly FaqEntry[] = [
  {
    question: 'How to calculate take home pay?',
    answer:
      'Start with your gross annual salary and subtract any salary sacrifice or net-pay pension contributions to find your taxable pay. Next, deduct your £12,570 tax-free Personal Allowance and apply the 2026/27 Income Tax bands for your region. Finally, subtract Class 1 National Insurance and any student loan repayments to reach your net annual and monthly take-home pay.',
  },
  {
    question: 'How do I calculate take home pay?',
    answer:
      'Enter your salary, pay frequency, tax region and tax code into our free 2026/27 calculator above. If you prefer working it out manually, take your annual gross earnings, subtract pension deductions and the £12,570 Personal Allowance, calculate Income Tax across each band, then deduct 8% National Insurance between £12,570 and £50,270 plus 2% above £50,270.',
  },
  {
    question: 'How to calculate pay after taxes?',
    answer:
      'To calculate pay after taxes in 2026/27, take your annual salary and deduct your Personal Allowance (£12,570 on tax code 1257L). Charge 20% Income Tax on taxable pay up to £37,700, 40% up to £125,140, and 45% above that in England, Wales and Northern Ireland. Then deduct Employee National Insurance at 8% on earnings from £12,570 to £50,270 and 2% above.',
  },
  {
    question: 'How can I calculate my take home pay after taxes?',
    answer:
      'You can calculate your take home pay after taxes immediately using the interactive tool above. Add your gross salary, hourly wage, or monthly pay, select England/Wales/NI or Scotland, choose your workplace pension scheme, and tick any student loan plan. The breakdown automatically adjusts for the £100,000 Personal Allowance taper and displays weekly, four-weekly, monthly, and annual figures.',
  },
  {
    question: 'Why is my tax code 1257L?',
    answer:
      'Tax code 1257L is the standard UK PAYE code for the 2026/27 tax year. Drop the L and multiply 1257 by 10 to see your tax-free Personal Allowance of £12,570. HMRC may issue a different code if you receive company benefits, owe tax from an earlier year, hold a second job, or earn over £100,000.',
  },
  {
    question: 'How does salary sacrifice increase my take home pay compared to standard pensions?',
    answer:
      'With salary sacrifice, you agree to reduce your contractual gross pay in exchange for an employer pension contribution of the same amount. Because your headline salary drops before payroll tax runs, you save both Income Tax at your marginal rate and 8% or 2% Employee National Insurance, boosting net take-home pay compared with Relief at Source.',
  },
  {
    question: 'What is the 60% tax trap between £100,000 and £125,140?',
    answer:
      'Once your adjusted net income exceeds £100,000, your £12,570 Personal Allowance shrinks by £1 for every £2 earned, hitting £0 at £125,140. Because every £2 earned removes £1 of tax-free allowance and drags it into the 40% band, you pay an effective 60% marginal Income Tax rate, or 62% once 2% National Insurance is included.',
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
      className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8"
    >
      <h2
        id="faq-heading"
        className="text-2xl font-bold tracking-tight text-[#172033]"
      >
        {title}
      </h2>
      <p className="mt-2 text-sm text-[#475569]">
        {subtitle}
      </p>

      <div className="mt-6 divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
        {faqs.map((item) => (
          <details key={item.question} className="group py-4" open>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-[#172033] marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]">
              <span>{item.question}</span>
              <span
                aria-hidden="true"
                className="shrink-0 text-sm font-medium text-[#005EB8] group-open:hidden"
              >
                Show
              </span>
              <span
                aria-hidden="true"
                className="hidden shrink-0 text-sm font-medium text-[#005EB8] group-open:inline"
              >
                Hide
              </span>
            </summary>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
