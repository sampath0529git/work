import { hourlyToEarnings } from '@/lib/wage/calc';
import { DEFAULT_HOURS, MINIMUM_WAGE, type AgeBand } from '@/lib/wage/config';
import { formatCurrency, formatHourlyRate } from '@/lib/wage/format';

interface BandRow {
  id: AgeBand;
  label: string;
  eligibility: string;
  currentRate: number;
  upcomingRate: number;
}

export function MinimumWageTable() {
  const bands: BandRow[] = [
    {
      id: '21plus',
      label: 'Aged 21 and over (National Living Wage)',
      eligibility: 'Statutory minimum for all eligible workers aged 21+.',
      currentRate: MINIMUM_WAGE.current.nlw21Plus,
      upcomingRate: MINIMUM_WAGE.upcoming.nlw21Plus,
    },
    {
      id: '18to20',
      label: 'Aged 18 to 20',
      eligibility: 'National Minimum Wage band for workers aged 18–20.',
      currentRate: MINIMUM_WAGE.current.age18to20,
      upcomingRate: MINIMUM_WAGE.upcoming.age18to20,
    },
    {
      id: 'under18',
      label: 'Under 18',
      eligibility: 'Workers above compulsory school leaving age and under 18.',
      currentRate: MINIMUM_WAGE.current.under18,
      upcomingRate: MINIMUM_WAGE.upcoming.under18,
    },
    {
      id: 'apprentice',
      label: 'Apprentice rate',
      eligibility:
        'Apprentices aged under 19, or aged 19+ in the first year of their apprenticeship.',
      currentRate: MINIMUM_WAGE.current.apprentice,
      upcomingRate: MINIMUM_WAGE.upcoming.apprentice,
    },
  ];

  return (
    <section
      aria-labelledby="minimum-wage-heading"
      className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="minimum-wage-heading"
          className="text-2xl font-bold tracking-tight text-[#172033]"
        >
          UK National Minimum Wage and National Living Wage rates
        </h2>
        <span className="text-xs font-semibold text-[#006B4E]">
          Effective from 1 April 2026
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[#475569]">
        UK employers must pay at least the statutory hourly floor for your age band (or apprentice status) across all paid working time. Weekly and annual illustrations below use a standard {DEFAULT_HOURS}-hour week across 52 weeks.
      </p>

      <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0]">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
            <tr>
              <th className="border-b border-[#E2E8F0] px-4 py-3">Age / worker category</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                From 1 April 2026
              </th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                Weekly ({DEFAULT_HOURS} hrs)
              </th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                Annual ({DEFAULT_HOURS} hrs)
              </th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">
                From 1 April 2027 (announced)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
            {bands.map((band) => {
              const earnings = hourlyToEarnings({
                hourlyRate: band.currentRate,
                hoursPerWeek: DEFAULT_HOURS,
                ageBand: band.id,
              });
              return (
                <tr key={band.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <span className="block font-semibold text-[#172033]">{band.label}</span>
                    <span className="mt-0.5 block text-xs text-[#475569]">{band.eligibility}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#006B4E]">
                    {formatHourlyRate(band.currentRate)}/hr
                  </td>
                  <td className="px-4 py-3 text-right text-[#172033]">
                    {formatCurrency(earnings.totalWeekly)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#172033]">
                    {formatCurrency(earnings.totalAnnual)}
                  </td>
                  <td className="px-4 py-3 text-right text-[#475569]">
                    {formatHourlyRate(band.upcomingRate)}/hr
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-[#475569]">
        Note: Apprentices aged 19 or over who have completed the first year of their apprenticeship are legally entitled to the full National Minimum Wage or National Living Wage rate for their age.
      </p>
    </section>
  );
}
