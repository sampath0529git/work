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

const numberFormatter = new Intl.NumberFormat('en-GB', {
  maximumFractionDigits: 0,
});

export function formatGBP(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return gbpFormatter.format(safe);
}

export function formatGBPWhole(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return gbpWholeFormatter.format(safe);
}

export function formatGBPSmart(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const roundedPence = Math.round((safe + Number.EPSILON) * 100);
  return roundedPence % 100 === 0 ? gbpWholeFormatter.format(roundedPence / 100) : gbpFormatter.format(safe);
}

export function formatPercent(decimalRate: number, fractionDigits = 1): string {
  const safe = Number.isFinite(decimalRate) ? decimalRate : 0;
  return `${(safe * 100).toFixed(fractionDigits)}%`;
}

export function formatSalarySlugLabel(salary: number): string {
  return `£${numberFormatter.format(salary)}`;
}
