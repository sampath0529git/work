import Link from 'next/link';
import { EXAMPLE_SALARIES } from '@/lib/tax/config';
import { calcTakeHome } from '@/lib/tax/calc';
import { formatGBP, formatGBPWhole, formatPercent } from '@/lib/tax/format';

export function ExamplesTable() {
  const rows = EXAMPLE_SALARIES.map((salary) => {
    const res = calcTakeHome({
      grossPay: salary,
      payPeriod: 'annual',
      region: 'rUK',
      taxCode: '1257L',
      pension: { type: 'none', mode: 'percent', value: 0 },
      studentLoanPlan: 'none',
      postgradLoan: false,
    });

    return {
      salary,
      annualNet: res.periods.takeHome.annual,
      monthlyNet: res.periods.takeHome.monthly,
      weeklyNet: res.periods.takeHome.weekly,
      incomeTax: res.incomeTax,
      ni: res.nationalInsurance,
      effectiveRate: res.effectiveTaxAndNiRate,
    };
  });

  return (
    <section
      id="examples-table"
      aria-labelledby="examples-heading"
      className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
    >
      <h2
        id="examples-heading"
        className="text-2xl font-bold tracking-tight text-[#172033]"
      >
        Monthly take home pay calculator examples
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#475569]">
        Calculated for the 2026/27 tax year in England, Wales and Northern Ireland (tax code 1257L, no pension contributions, no student loan). Select any salary row for a full breakdown.
      </p>

      <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0]">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
            <tr>
              <th className="border-b border-[#E2E8F0] px-4 py-3">Gross salary</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Income Tax</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">National Insurance</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Annual take-home</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Monthly take-home</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Weekly take-home</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Tax &amp; NI %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
            {rows.map((row) => (
              <tr key={row.salary} className="transition-colors hover:bg-[#F8FAFC]">
                <td className="px-4 py-3 font-semibold text-[#005EB8]">
                  <Link
                    href={`/take-home-pay-calculator/?salary=${row.salary}`}
                    className="underline decoration-[#005EB8]/40 underline-offset-2 hover:decoration-[#005EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
                  >
                    {formatGBPWhole(row.salary)} after tax
                  </Link>
                </td>
                <td className="px-4 py-3 text-right text-[#475569]">{formatGBP(row.incomeTax)}</td>
                <td className="px-4 py-3 text-right text-[#475569]">{formatGBP(row.ni)}</td>
                <td className="px-4 py-3 text-right font-semibold text-[#172033]">
                  {formatGBP(row.annualNet)}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-[#006B4E]">
                  {formatGBP(row.monthlyNet)}
                </td>
                <td className="px-4 py-3 text-right text-[#172033]">{formatGBP(row.weeklyNet)}</td>
                <td className="px-4 py-3 text-right text-[#475569]">
                  {formatPercent(row.effectiveRate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
