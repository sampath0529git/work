import Link from 'next/link';
import { hourlyToEarnings, salaryToHourly } from '@/lib/wage/calc';
import { formatRateSlug } from '@/lib/wage/config';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatHourlyRate,
} from '@/lib/wage/format';

const TABLE_HOURLY_RATES = [
  10, 11, 12, 12.71, 13, 14, 15, 16, 17, 18, 19, 20, 22, 25, 28, 30, 35, 40, 45, 50,
];

const TABLE_SALARIES = [
  20000, 25000, 30000, 35000, 40000, 45000, 50000, 55000, 60000, 70000, 75000, 80000,
  90000, 100000,
];

interface ConversionTableProps {
  mode?: 'hourly' | 'salary' | 'both';
}

export function ConversionTable({ mode = 'both' }: ConversionTableProps) {
  const showHourly = mode === 'hourly' || mode === 'both';
  const showSalary = mode === 'salary' || mode === 'both';

  return (
    <div className="space-y-10">
      {showHourly && (
        <section
          aria-labelledby="hourly-conversion-table-heading"
          className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8"
        >
          <h2
            id="hourly-conversion-table-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Hourly wage conversion table
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Quick UK conversion from common hourly rates between £10 and £50 per hour into daily, weekly, monthly and annual gross pay (52 paid weeks, before tax and National Insurance). Select any hourly rate for a full breakdown.
          </p>

          <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Hourly rate</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Daily (7.5h)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Daily (8h)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Weekly (37.5h)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Monthly (37.5h)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Annual (37.5h)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Annual (40h)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {TABLE_HOURLY_RATES.map((rate) => {
                  const res375 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 37.5 });
                  const res40 = hourlyToEarnings({ hourlyRate: rate, hoursPerWeek: 40 });
                  const slug = formatRateSlug(rate);
                  const isNlw = Math.abs(rate - 12.71) < 0.001;

                  return (
                    <tr key={slug} className={isNlw ? 'bg-[#ECFDF5]/50' : 'hover:bg-[#F8FAFC]'}>
                      <td className="px-4 py-2.5 font-semibold">
                        <Link
                          href={`/hourly-wage-calculator/hourly-to-annual/${slug}/`}
                          className="text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
                        >
                          {formatHourlyRate(rate)}/hr
                        </Link>
                        {isNlw && (
                          <span className="ml-2 text-xs font-semibold text-[#006B4E]">
                            (NLW)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatCurrency(res375.totalDaily)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatCurrency(res40.totalDaily)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatCurrency(res375.totalWeekly)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatCurrency(res375.totalMonthly)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                        {formatCurrency(res375.totalAnnual)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatCurrency(res40.totalAnnual)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showSalary && (
        <section
          aria-labelledby="salary-to-hourly-table-heading"
          className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8"
        >
          <h2
            id="salary-to-hourly-table-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Salary to hourly wage table
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            See what an annual UK salary from £20,000 to £100,000 works out to per hour across 35-hour, 37.5-hour and 40-hour full-time contracts (52-week basis). Click any salary for full hourly, daily and weekly figures.
          </p>

          <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Annual salary</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Monthly</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Weekly</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Hourly (35h)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Hourly (37.5h)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    Hourly (40h)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {TABLE_SALARIES.map((salary) => {
                  const res35 = salaryToHourly({ salary, hoursPerWeek: 35 });
                  const res375 = salaryToHourly({ salary, hoursPerWeek: 37.5 });
                  const res40 = salaryToHourly({ salary, hoursPerWeek: 40 });

                  return (
                    <tr key={salary} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-2.5 font-semibold">
                        <Link
                          href={`/hourly-wage-calculator/annual-to-hourly/${salary}/`}
                          className="text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
                        >
                          {formatCurrencyWhole(salary)}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatCurrency(res375.monthlyPay)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatCurrency(res375.weeklyPay)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatHourlyRate(res35.hourlyRate)}/hr
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                        {formatHourlyRate(res375.hourlyRate)}/hr
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">
                        {formatHourlyRate(res40.hourlyRate)}/hr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
