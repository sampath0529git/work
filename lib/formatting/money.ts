import Decimal from 'decimal.js';

Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export function poundsToPence(pounds: number | string): number {
  const value = new Decimal(pounds || 0);
  return value.mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function penceToPounds(pence: number): number {
  return new Decimal(pence).div(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

export function roundHalfUpPence(value: Decimal | number): number {
  return new Decimal(value).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function multiplyPence(pence: number, factor: number | Decimal): number {
  return roundHalfUpPence(new Decimal(pence).mul(factor));
}

export function dividePence(pence: number, divisor: number | Decimal): number {
  if (new Decimal(divisor).isZero()) return 0;
  return roundHalfUpPence(new Decimal(pence).div(divisor));
}

export function formatPenceAsGbp(pence: number, options?: { showZeroDecimals?: boolean }): string {
  const pounds = penceToPounds(pence);
  const showZero = options?.showZeroDecimals ?? true;
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: showZero ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(pounds);
}

export function formatPercent(rateDecimal: number, fractionDigits = 1): string {
  return `${new Decimal(rateDecimal).mul(100).toFixed(fractionDigits)}%`;
}

export function formatUkDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
