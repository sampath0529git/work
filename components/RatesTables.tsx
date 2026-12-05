import { DEFAULT_TAX_YEAR, TAX_YEARS, type TaxBandConfig } from '@/lib/tax/config';
import { formatGBPWhole, formatGBP } from '@/lib/tax/format';

function buildBandRows(
  bands: TaxBandConfig[],
  personalAllowance: number,
  taperZeroAt: number,
  secondToLastBandId: string,
) {
  return bands.reduce<
    Array<{
      name: string;
      range: string;
      rate: string;
      nextCursor: number;
    }>
  >((acc, band) => {
    const from = acc.length === 0 ? personalAllowance : acc[acc.length - 1].nextCursor;
    const to = band.width === null ? null : from + band.width;
    const range =
      to === null
        ? `Over ${formatGBPWhole(taperZeroAt)}`
        : `${formatGBPWhole(from + 1)} to ${formatGBPWhole(
            band.id === secondToLastBandId ? taperZeroAt : to,
          )}`;

    acc.push({
      name: band.name,
      range,
      rate: `${Math.round(band.rate * 100)}%`,
      nextCursor: to ?? from,
    });
    return acc;
  }, []);
}

export function RatesTables() {
  const cfg = TAX_YEARS[DEFAULT_TAX_YEAR];
  const pa = cfg.personalAllowance.standard;

  const rukRows = buildBandRows(
    cfg.incomeTax.rUK.bands,
    pa,
    cfg.personalAllowance.taperZeroAt,
    'higher',
  );
  const scotRows = buildBandRows(
    cfg.incomeTax.scotland.bands,
    pa,
    cfg.personalAllowance.taperZeroAt,
    'advanced',
  );

  const loanRows = Object.values(cfg.studentLoans);

  return (
    <section
      id="rates-tables"
      aria-labelledby="rates-heading"
      className="space-y-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
    >
      <div>
        <h2
          id="rates-heading"
          className="text-2xl font-bold tracking-tight text-[#172033]"
        >
          2026/27 income tax, National Insurance and student loan rates
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          All thresholds below come directly from the {cfg.label} UK tax year configuration ({cfg.effectiveFrom} to {cfg.effectiveTo}). Your Personal Allowance is {formatGBPWhole(pa)} on standard tax code {cfg.defaultTaxCode}, tapering by £1 for every £2 earned above {formatGBPWhole(cfg.personalAllowance.taperThreshold)} until reaching £0 at {formatGBPWhole(cfg.personalAllowance.taperZeroAt)}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="text-base font-bold text-[#172033]">
            Income Tax: {cfg.incomeTax.rUK.label}
          </h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[340px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Band</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Income range (1257L)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Tax rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                <tr>
                  <td className="px-4 py-3 font-medium text-[#172033]">Personal Allowance</td>
                  <td className="px-4 py-3 text-[#475569]">Up to {formatGBPWhole(pa)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-[#006B4E]">0%</td>
                </tr>
                {rukRows.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-3 font-medium text-[#172033]">{row.name}</td>
                    <td className="px-4 py-3 text-[#475569]">{row.range}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#172033]">{row.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-[#172033]">
            Scottish Income Tax ({cfg.label})
          </h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[340px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Band</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Income range (S1257L)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Tax rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                <tr>
                  <td className="px-4 py-3 font-medium text-[#172033]">Personal Allowance</td>
                  <td className="px-4 py-3 text-[#475569]">Up to {formatGBPWhole(pa)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-[#006B4E]">0%</td>
                </tr>
                {scotRows.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-3 font-medium text-[#172033]">{row.name}</td>
                    <td className="px-4 py-3 text-[#475569]">{row.range}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#172033]">{row.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="text-base font-bold text-[#172033]">
            Class 1 Employee National Insurance (Category A)
          </h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[340px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Earnings threshold</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Annual / Monthly / Weekly</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">NI rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                <tr>
                  <td className="px-4 py-3 font-medium text-[#172033]">Below Primary Threshold</td>
                  <td className="px-4 py-3 text-[#475569]">
                    Up to {formatGBPWhole(cfg.nationalInsurance.primaryThresholdAnnual)} ({formatGBPWhole(cfg.nationalInsurance.primaryThresholdMonthly)}/mo)
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#006B4E]">0%</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#172033]">Main NI band</td>
                  <td className="px-4 py-3 text-[#475569]">
                    {formatGBPWhole(cfg.nationalInsurance.primaryThresholdAnnual)} to {formatGBPWhole(cfg.nationalInsurance.upperEarningsLimitAnnual)} ({formatGBPWhole(cfg.nationalInsurance.primaryThresholdWeekly)}–{formatGBPWhole(cfg.nationalInsurance.upperEarningsLimitWeekly)}/wk)
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#172033]">
                    {Math.round(cfg.nationalInsurance.mainRate * 100)}%
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#172033]">Above Upper Earnings Limit</td>
                  <td className="px-4 py-3 text-[#475569]">
                    Over {formatGBPWhole(cfg.nationalInsurance.upperEarningsLimitAnnual)} ({formatGBPWhole(cfg.nationalInsurance.upperEarningsLimitMonthly)}/mo)
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#172033]">
                    {Math.round(cfg.nationalInsurance.upperRate * 100)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-[#172033]">
            Student Loan Repayment Thresholds ({cfg.label})
          </h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[340px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Plan</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3">Annual / Monthly threshold</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-3 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {loanRows.map((loan) => (
                  <tr key={loan.id}>
                    <td className="px-4 py-3 font-medium text-[#172033]">{loan.name}</td>
                    <td className="px-4 py-3 text-[#475569]">
                      {formatGBPWhole(loan.annualThreshold)}/yr ({formatGBP(loan.monthlyThreshold)}/mo)
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#172033]">
                      {Math.round(loan.rate * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
