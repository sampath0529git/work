const gbpFormatter = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const gbpWholeFormatter = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return gbpFormatter.format(safe);
}

export function formatCurrencyWhole(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return gbpWholeFormatter.format(safe);
}

export function formatHourlyRate(rate: number): string {
  const safe = Number.isFinite(rate) ? rate : 0;
  return gbpFormatter.format(safe);
}

export function formatHours(hours: number): string {
  const safe = Number.isFinite(hours) ? hours : 0;
  return Number.isInteger(safe) ? String(safe) : safe.toFixed(2).replace(/\.?0+$/, '');
}

export function formatDays(days: number): string {
  const safe = Number.isFinite(days) ? days : 0;
  return Number.isInteger(safe) ? String(safe) : safe.toFixed(1).replace(/\.0$/, '');
}

export function formatFteFraction(fraction: number): string {
  const safe = Number.isFinite(fraction) ? fraction : 0;
  return safe.toFixed(2).replace(/\.?0+$/, '');
}

export function formatFtePercent(fraction: number): string {
  const pct = (Number.isFinite(fraction) ? fraction : 0) * 100;
  return `${Number.isInteger(pct) ? String(pct) : pct.toFixed(1).replace(/\.0$/, '')}%`;
}
