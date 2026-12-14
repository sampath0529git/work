'use client';

import { formatGBP, formatPercent } from '@/lib/tax/format';

interface PayChartProps {
  grossPay: number;
  takeHomePay: number;
  incomeTax: number;
  nationalInsurance: number;
  pensionEmployee: number;
  studentLoan: number;
}

interface ChartSegment {
  id: string;
  label: string;
  amount: number;
  color: string;
}

export function PayChart({
  grossPay,
  takeHomePay,
  incomeTax,
  nationalInsurance,
  pensionEmployee,
  studentLoan,
}: PayChartProps) {
  const safeTotal = Math.max(
    grossPay,
    takeHomePay + incomeTax + nationalInsurance + pensionEmployee + studentLoan,
    1,
  );

  const segments: ChartSegment[] = [
    { id: 'take-home', label: 'Take home pay', amount: takeHomePay, color: '#007958' },
    { id: 'income-tax', label: 'Income Tax', amount: incomeTax, color: '#005EB8' },
    { id: 'ni', label: 'National Insurance', amount: nationalInsurance, color: '#D97706' },
    { id: 'pension', label: 'Pension', amount: pensionEmployee, color: '#6366F1' },
    { id: 'student-loan', label: 'Student loan', amount: studentLoan, color: '#DC2626' },
  ].filter((seg) => seg.amount > 0.01);

  const svgWidth = 600;
  const svgHeight = 36;
  let runningX = 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-medium text-[#475569]">
        <span>Pay breakdown share of gross income</span>
        <span className="tabular-nums">{formatGBP(grossPay)}/yr total</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-7 w-full rounded-md"
          role="img"
          aria-label={segments
            .map(
              (seg) =>
                `${seg.label}: ${formatGBP(seg.amount)} (${formatPercent(seg.amount / safeTotal)})`,
            )
            .join(', ')}
        >
          {segments.map((seg) => {
            const width = (seg.amount / safeTotal) * svgWidth;
            const x = runningX;
            runningX += width;
            return (
              <rect
                key={seg.id}
                x={x}
                y={0}
                width={Math.max(width, 1)}
                height={svgHeight}
                fill={seg.color}
              >
                <title>
                  {seg.label}: {formatGBP(seg.amount)} ({formatPercent(seg.amount / safeTotal)})
                </title>
              </rect>
            );
          })}
        </svg>
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
        {segments.map((seg) => (
          <li key={seg.id} className="flex items-center justify-between gap-2 text-[#172033]">
            <span className="flex items-center gap-2 truncate">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate text-[#475569]">{seg.label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {formatPercent(seg.amount / safeTotal)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
