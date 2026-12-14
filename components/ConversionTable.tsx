import Link from 'next/link';
import { hourlyToEarnings, proRataSalary, salaryToHourly } from '@/lib/wage/calc';
import {
  DEFAULT_FT_DAYS,
  DEFAULT_FT_HOURS,
  PART_TIME_CONVERSION_HOURS,
  PART_TIME_CONVERSION_SALARIES,
  formatRateSlug,
} from '@/lib/wage/config';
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
  mode?: 'hourly' | 'salary' | 'part-time' | 'both';
}

export function ConversionTable({ mode = 'both' }: ConversionTableProps) {
  const showHourly = mode === 'hourly' || mode === 'both';
  const showSalary = mode === 'salary' || mode === 'both';
  const showPartTime = mode === 'part-time';

  return (
    <div className="space-y-10">
      {showHourly && (
        <section
          aria-labelledby="hourly-conversion-table-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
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
                          href={`/hourly-wage-calculator/?mode=hourly-to-earnings&rate=${rate}`}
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
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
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
                          href={`/hourly-wage-calculator/?mode=salary-to-hourly&salary=${salary}`}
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

      {showPartTime && (
        <section
          aria-labelledby="part-time-conversion-table-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
        >
          <h2
            id="part-time-conversion-table-heading"
            className="text-2xl font-bold tracking-tight text-[#172033]"
          >
            Part time salary conversion table
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Pro rata annual gross pay for full-time equivalent (FTE) salaries from £20,000 to £60,000 across 20, 24 and 30 hours per week (based on a {DEFAULT_FT_HOURS}-hour full-time week) and 2, 3 or 4 days per week (on a {DEFAULT_FT_DAYS}-day week). Select any pro rata day figure for a full monthly and holiday breakdown.
          </p>

          <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">FTE salary</th>
                  {PART_TIME_CONVERSION_HOURS.map((hrs) => (
                    <th key={hrs} className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                      {hrs} hrs/wk
                    </th>
                  ))}
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    2 days/wk (40%)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    3 days/wk (60%)
                  </th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                    4 days/wk (80%)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {PART_TIME_CONVERSION_SALARIES.map((fteSalary) => {
                  const h20 = proRataSalary({
                    fullTimeSalary: fteSalary,
                    basis: 'hours',
                    fullTimeHours: DEFAULT_FT_HOURS,
                    partTimeHours: 20,
                  });
                  const h24 = proRataSalary({
                    fullTimeSalary: fteSalary,
                    basis: 'hours',
                    fullTimeHours: DEFAULT_FT_HOURS,
                    partTimeHours: 24,
                  });
                  const h30 = proRataSalary({
                    fullTimeSalary: fteSalary,
                    basis: 'hours',
                    fullTimeHours: DEFAULT_FT_HOURS,
                    partTimeHours: 30,
                  });
                  const d2 = proRataSalary({
                    fullTimeSalary: fteSalary,
                    basis: 'days',
                    fullTimeDays: DEFAULT_FT_DAYS,
                    partTimeDays: 2,
                  });
                  const d3 = proRataSalary({
                    fullTimeSalary: fteSalary,
                    basis: 'days',
                    fullTimeDays: DEFAULT_FT_DAYS,
                    partTimeDays: 3,
                  });
                  const d4 = proRataSalary({
                    fullTimeSalary: fteSalary,
                    basis: 'days',
                    fullTimeDays: DEFAULT_FT_DAYS,
                    partTimeDays: 4,
                  });

                  return (
                    <tr key={fteSalary} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-2.5 font-semibold text-[#172033]">
                        <Link
                          href={`/part-time-salary-calculator/?basis=days&fte=${fteSalary}&ptDays=3`}
                          className="text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
                        >
                          {formatCurrencyWhole(fteSalary)}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatCurrencyWhole(h20.annualSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatCurrencyWhole(h24.annualSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">
                        {formatCurrencyWhole(h30.annualSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium">
                        <Link
                          href={`/part-time-salary-calculator/?basis=days&fte=${fteSalary}&ptDays=2`}
                          className="text-[#005EB8] hover:underline"
                        >
                          {formatCurrencyWhole(d2.annualSalary)}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        <Link
                          href={`/part-time-salary-calculator/?basis=days&fte=${fteSalary}&ptDays=3`}
                          className="text-[#006B4E] hover:underline"
                        >
                          {formatCurrencyWhole(d3.annualSalary)}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium">
                        <Link
                          href={`/part-time-salary-calculator/?basis=days&fte=${fteSalary}&ptDays=4`}
                          className="text-[#005EB8] hover:underline"
                        >
                          {formatCurrencyWhole(d4.annualSalary)}
                        </Link>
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
