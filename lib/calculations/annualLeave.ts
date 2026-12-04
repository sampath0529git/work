import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId } from '@/lib/tax/types';

export type HolidayBasis = 'days' | 'hours' | 'irregular-hours';

export interface AnnualLeaveInput {
  basis: HolidayBasis;
  daysPerWeek?: number;
  hoursPerWeek?: number;
  irregularHoursWorked?: number;
  /** Proportion of leave year worked (0-1, or derived from start/end dates) */
  leaveYearFraction?: number;
  leaveYearStartIso?: string;
  leaveYearEndIso?: string;
  workerStartOrLeaveIso?: string;
  employmentMode?: 'full-year' | 'joiner' | 'leaver';
  bankHolidaysCount?: number;
  taxYearId?: TaxYearId;
}

export interface AnnualLeaveResult {
  basis: HolidayBasis;
  statutoryFullYearEntitlement: number;
  proRataEntitlement: number;
  unitLabel: 'days' | 'hours';
  proportionWorked: number;
  cappedAtStatutory28Days: boolean;
  bankHolidaysCount: number;
  remainingIfBankHolidaysIncluded: number;
}

function diffDaysInclusive(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const ms = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(ms / 86_400_000) + 1);
}

export function calculateAnnualLeave(input: AnnualLeaveInput): AnnualLeaveResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const { statutoryWeeks, statutoryDaysFullTimeCap, irregularHoursAccrualPercent } =
    config.holiday;

  const bankHolidays = Math.max(0, input.bankHolidaysCount ?? 8);

  let proportionWorked = input.leaveYearFraction ?? 1;
  if (
    input.employmentMode &&
    input.employmentMode !== 'full-year' &&
    input.leaveYearStartIso &&
    input.leaveYearEndIso &&
    input.workerStartOrLeaveIso
  ) {
    const totalYearDays = Math.max(1, diffDaysInclusive(input.leaveYearStartIso, input.leaveYearEndIso));
    const workedDays =
      input.employmentMode === 'joiner'
        ? diffDaysInclusive(input.workerStartOrLeaveIso, input.leaveYearEndIso)
        : diffDaysInclusive(input.leaveYearStartIso, input.workerStartOrLeaveIso);
    proportionWorked = Math.min(1, Math.max(0, workedDays / totalYearDays));
  }

  if (input.basis === 'irregular-hours') {
    const hoursWorked = Math.max(0, input.irregularHoursWorked ?? 0);
    const accrued = new Decimal(hoursWorked)
      .mul(irregularHoursAccrualPercent)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber();

    return {
      basis: 'irregular-hours',
      statutoryFullYearEntitlement: accrued,
      proRataEntitlement: accrued,
      unitLabel: 'hours',
      proportionWorked: 1,
      cappedAtStatutory28Days: false,
      bankHolidaysCount: bankHolidays,
      remainingIfBankHolidaysIncluded: accrued,
    };
  }

  if (input.basis === 'hours') {
    const hoursPerWeek = Math.max(0, input.hoursPerWeek ?? 37.5);
    const fullYearHours = new Decimal(hoursPerWeek).mul(statutoryWeeks);
    // Statutory cap is 28 days for 5+ days/week -> equivalent hours cap if working >5 days at standard day length
    const statutoryFullYearEntitlement = fullYearHours
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber();
    const proRataEntitlement = fullYearHours
      .mul(proportionWorked)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber();

    return {
      basis: 'hours',
      statutoryFullYearEntitlement,
      proRataEntitlement,
      unitLabel: 'hours',
      proportionWorked,
      cappedAtStatutory28Days: false,
      bankHolidaysCount: bankHolidays,
      remainingIfBankHolidaysIncluded: proRataEntitlement,
    };
  }

  const daysPerWeek = Math.max(0, input.daysPerWeek ?? 5);
  const rawFullYearDays = new Decimal(daysPerWeek).mul(statutoryWeeks);
  const capped = rawFullYearDays.greaterThan(statutoryDaysFullTimeCap);
  const fullYearDays = capped
    ? new Decimal(statutoryDaysFullTimeCap)
    : rawFullYearDays;

  const statutoryFullYearEntitlement = fullYearDays
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    .toNumber();

  const proRataEntitlement = fullYearDays
    .mul(proportionWorked)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    .toNumber();

  const proRataBankHolidays = new Decimal(bankHolidays)
    .mul(Math.min(1, daysPerWeek / 5))
    .mul(proportionWorked)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    .toNumber();

  return {
    basis: 'days',
    statutoryFullYearEntitlement,
    proRataEntitlement,
    unitLabel: 'days',
    proportionWorked,
    cappedAtStatutory28Days: capped,
    bankHolidaysCount: bankHolidays,
    remainingIfBankHolidaysIncluded: Math.max(
      0,
      new Decimal(proRataEntitlement)
        .minus(proRataBankHolidays)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        .toNumber(),
    ),
  };
}
