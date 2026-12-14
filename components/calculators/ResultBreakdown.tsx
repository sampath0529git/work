import { AlertTriangle, Info } from 'lucide-react';

export interface HeadlineMetric {
  label: string;
  value: string;
  sublabel?: string;
  highlight?: boolean;
}

export interface BreakdownRow {
  label: string;
  annual?: string;
  monthly?: string;
  weekly?: string;
  value?: string;
  emphasis?: 'total' | 'deduction' | 'normal';
}

interface ResultPanelProps {
  title: string;
  subtitle?: string;
  headlines: HeadlineMetric[];
  rows?: BreakdownRow[];
  multiPeriod?: boolean;
  warnings?: string[];
  notes?: string[];
  emptyMessage?: string;
}

export function ResultPanel({
  title,
  subtitle,
  headlines,
  rows = [],
  multiPeriod = false,
  warnings = [],
  notes = [],
  emptyMessage,
}: ResultPanelProps) {
  if (emptyMessage) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-4 backdrop-blur-md shadow-[0_8px_30px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7"
    >
      <div>
        <h2 className="text-xl font-bold text-[#172033]">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>}
      </div>

      {/* Headline KPIs */}
      <div className="grid gap-4 sm:grid-cols-2">
        {headlines.map((metric) => (
          <div
            key={metric.label}
            className={`rounded-xl border p-4 backdrop-blur-md ${
              metric.highlight
                ? 'border-white/25 bg-[#007958]/92 text-white shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]'
                : 'border-white/80 bg-[#F4F7FA]/75 text-[#172033] ring-1 ring-[#E2E8F0]/80'
            }`}
          >
            <p
              className={`text-xs font-medium ${
                metric.highlight ? 'text-white/90' : 'text-[#475569]'
              }`}
            >
              {metric.label}
            </p>
            <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {metric.value}
            </p>
            {metric.sublabel && (
              <p
                className={`mt-1 text-xs ${
                  metric.highlight ? 'text-white/90' : 'text-[#475569]'
                }`}
              >
                {metric.sublabel}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div
          role="status"
          className="space-y-2 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
        >
          {warnings.map((warning) => (
            <div key={warning} className="flex items-start gap-2">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      )}

      {/* Breakdown Table */}
      {rows.length > 0 && (
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="min-w-[140px] py-2.5 pr-4">
                  Item
                </th>
                {multiPeriod ? (
                  <>
                    <th scope="col" className="whitespace-nowrap py-2.5 px-3 text-right">
                      Annual
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 px-3 text-right">
                      Monthly
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right">
                      Weekly
                    </th>
                  </>
                ) : (
                  <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                    Amount
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {rows.map((row) => {
                const rowClass =
                  row.emphasis === 'total'
                    ? 'font-bold text-[#006B4E] bg-[#F4F7FA]'
                    : row.emphasis === 'deduction'
                      ? 'text-[#172033]'
                      : 'text-[#172033]';

                return (
                  <tr key={row.label} className={rowClass}>
                    <td className="py-3 pr-4">{row.label}</td>
                    {multiPeriod ? (
                      <>
                        <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                          {row.annual ?? '—'}
                        </td>
                        <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                          {row.monthly ?? '—'}
                        </td>
                        <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                          {row.weekly ?? '—'}
                        </td>
                      </>
                    ) : (
                      <td className="whitespace-nowrap py-3 pl-4 text-right font-mono tabular-nums">
                        {row.value ?? '—'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Notes */}
      {notes.length > 0 && (
        <div className="space-y-1.5 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          {notes.map((note) => (
            <p key={note} className="flex items-start gap-2">
              <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006B4E]" />
              <span>{note}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function TwoColumnCalculatorGrid({
  form,
  results,
}: {
  form: React.ReactNode;
  results: React.ReactNode;
}) {
  return (
    <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-12">
      <section aria-label="Calculator inputs" className="min-w-0 lg:col-span-5">
        {form}
      </section>
      <section aria-label="Calculation results" className="min-w-0 lg:col-span-7">
        {results}
      </section>
    </div>
  );
}
