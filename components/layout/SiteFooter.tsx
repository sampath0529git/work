import Link from 'next/link';
import { SITE_CONFIG } from '@/data/routes';

const SALARY_PAY_LINKS = [
  { label: 'Take Home Pay', href: '/take-home-pay-calculator/' },
  { label: 'Hourly Wage', href: '/hourly-wage-calculator/' },
  { label: 'Salary to Hourly Rate', href: '/salary-to-hourly-rate-calculator/' },
  { label: 'Part-Time Salary', href: '/part-time-salary-calculator/' },
  { label: 'Overtime Pay', href: '/overtime-pay-calculator/' },
  { label: 'Student Loan Repayment', href: '/student-loan-repayment-calculator/' },
];

const TAX_SELF_EMPLOYED_LINKS = [
  { label: 'IR35 Take Home Pay', href: '/ir35-calculator/' },
  { label: 'Self-Employed Tax', href: '/self-employed-tax-calculator/' },
  { label: 'Sole Trader Tax', href: '/sole-trader-tax-calculator/' },
  { label: 'Self Assessment Tax', href: '/self-assessment-tax-calculator/' },
  { label: 'VAT Calculator', href: '/vat-calculator/' },
  { label: 'National Insurance', href: '/national-insurance-calculator/' },
  { label: 'Employer NI', href: '/employer-ni-calculator/' },
  { label: 'Employment Cost', href: '/employment-cost-calculator/' },
];

const PENSIONS_LEAVE_LINKS = [
  { label: 'Salary Sacrifice', href: '/salary-sacrifice-calculator/' },
  { label: 'Workplace Pension', href: '/workplace-pension-calculator/' },
  { label: 'Pension Tax Relief', href: '/pension-tax-relief-calculator/' },
  { label: 'Pension Drawdown', href: '/pension-drawdown-calculator/' },
  { label: 'Annual Leave', href: '/annual-leave-calculator/' },
  { label: 'Statutory Sick Pay', href: '/statutory-sick-pay-calculator/' },
  { label: 'Maternity Pay', href: '/maternity-pay-calculator/' },
  { label: 'Redundancy Pay', href: '/redundancy-calculator/' },
  { label: 'NHS Salary', href: '/nhs-salary-calculator/' },
];

const GOVERNANCE_LINKS = [
  { label: 'All Calculators', href: '/calculators/' },
  { label: 'UK Guides & Blog', href: '/blog/' },
  { label: 'About Us', href: '/about/' },
  { label: 'Disclaimer', href: '/disclaimer/' },
  { label: 'Privacy Policy', href: '/privacy-policy/' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions/' },
  { label: 'Contact', href: '/contact/' },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/80 bg-[#EEF2F6]/80 text-[#172033] backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Column 1: Salary & Pay */}
          <div>
            <h2 className="text-sm font-bold text-[#172033]">Salary &amp; Pay</h2>
            <ul className="mt-3 space-y-1.5">
              {SALARY_PAY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-1 text-sm text-[#475569] hover:text-[#005EB8] hover:underline underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Tax & Self-Employed */}
          <div>
            <h2 className="text-sm font-bold text-[#172033]">Tax &amp; Self-Employed</h2>
            <ul className="mt-3 space-y-1.5">
              {TAX_SELF_EMPLOYED_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-1 text-sm text-[#475569] hover:text-[#005EB8] hover:underline underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Pensions & Leave */}
          <div>
            <h2 className="text-sm font-bold text-[#172033]">Pensions &amp; Leave</h2>
            <ul className="mt-3 space-y-1.5">
              {PENSIONS_LEAVE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-1 text-sm text-[#475569] hover:text-[#005EB8] hover:underline underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Trust & Governance */}
          <div>
            <h2 className="text-sm font-bold text-[#172033]">Trust &amp; Governance</h2>
            <ul className="mt-3 space-y-1.5">
              {GOVERNANCE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-1 text-sm text-[#475569] hover:text-[#005EB8] hover:underline underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 5: UK Payroll Dataset */}
          <div>
            <h2 className="text-sm font-bold text-[#172033]">UK Payroll Dataset</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              Configured for the 2026/27 UK tax year (6 April 2026 – 5 April 2027) across England,
              Wales, Scotland, and Northern Ireland.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              All calculations run locally in your browser. No personal salary, tax code, or
              payslip data is stored.
            </p>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-white/80 bg-white/60 px-5 py-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#D8E1EB]/80 backdrop-blur-sm">
          {SITE_CONFIG.brandName} is an independent UK informational website and is not affiliated
          with or endorsed by HMRC or the UK Government. These calculators provide estimates for
          general information purposes only and are not a substitute for professional tax, financial,
          or legal advice.
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#D8E1EB] pt-6 text-xs text-[#475569]">
          <p>
            &copy; 2026 {SITE_CONFIG.brandName} ({SITE_CONFIG.domain}). Independent UK payroll, tax
            &amp; employment reference tool.
          </p>
          <Link href="/" className="font-display text-sm font-bold text-[#172033]">
            {SITE_CONFIG.brandName}
          </Link>
        </div>
      </div>
    </footer>
  );
}
