import { ChevronDown, HelpCircle } from 'lucide-react';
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
  {
    question: 'Which student loan thresholds apply in 2026/27?',
    answer:
      'For the 2026/27 tax year, undergraduate student loans deduct 9% above £26,900 (Plan 1), £29,385 (Plan 2), £33,795 (Plan 4 Scotland), and £25,000 (Plan 5). Postgraduate loans deduct 6% on earnings above £21,000 and can run alongside an undergraduate plan.',
  },
  {
    question: 'How are bonuses and overtime taxed on my payslip?',
    answer:
      'PAYE Income Tax is calculated cumulatively across the tax year, so any over-deduction in a bonus month normally balances out over later payslips. Class 1 Employee National Insurance and student loan deductions are assessed per pay period, meaning a large monthly bonus above £4,189 triggers 2% NI on the excess rather than 8%.',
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
