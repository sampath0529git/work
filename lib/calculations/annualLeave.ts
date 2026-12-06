import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId } from '@/lib/tax/types';

export type HolidayBasis = 'days' | 'hours' | 'irregular-hours';
export type UkLeaveNation = 'england-wales' | 'scotland' | 'northern-ireland' | 'custom';
export type BankHolidayTreatment = 'included' | 'additional';
export type EntitlementScheme =
  | 'statutory'
  | 'nhs-under-5'
  | 'nhs-5-to-10'
  | 'nhs-10-plus'
  | 'custom';
export type HolidayPayRateUnit = 'none' | 'hourly' | 'daily' | 'annual';

export interface AnnualLeaveInput {
  basis: HolidayBasis;
  daysPerWeek?: number;
  hoursPerWeek?: number;
  fullTimeHoursPerWeek?: number;
  irregularHoursWorked?: number;
  /** Optional continuous service years (auto-selects NHS tier when NHS mode used or shown for reference). */
  yearsOfService?: number;
  entitlementScheme?: EntitlementScheme;
  /** Custom full-time annual leave days (excluding bank holidays if treatment is 'additional', or total if 'included'). */
  customFullTimeDays?: number;
  /** Proportion of leave year worked (0-1, or derived from start/end dates or monthsWorked). */
  leaveYearFraction?: number;
  monthsWorkedInYear?: number;
  leaveYearStartIso?: string;
  leaveYearEndIso?: string;
  workerStartOrLeaveIso?: string;
  employmentMode?: 'full-year' | 'joiner' | 'leaver';
  ukNation?: UkLeaveNation;
  bankHolidaysCount?: number;
  bankHolidayTreatment?: BankHolidayTreatment;
  leaveAlreadyTaken?: number;
  carriedOverLeave?: number;
  payRateUnit?: HolidayPayRateUnit;
  payRatePence?: number;
  taxYearId?: TaxYearId;
}

export interface AnnualLeaveResult {
  basis: HolidayBasis;
  entitlementScheme: EntitlementScheme;
  statutoryFullYearEntitlement: number;
  proRataEntitlement: number;
  roundedUpHalfDayEntitlement: number;
  equivalentHours: number;
  equivalentDays: number;
  fullTimeEquivalentDays: number;
  proRataFtePercent: number;
  unitLabel: 'days' | 'hours';
  proportionWorked: number;
  cappedAtStatutory28Days: boolean;
  ukNation: UkLeaveNation;
  bankHolidaysCount: number;
  proRataBankHolidays: number;
  bankHolidayTreatment: BankHolidayTreatment;
  totalEntitlementWithBankHolidays: number;
  remainingIfBankHolidaysIncluded: number;
  carriedOverLeaveApplied: number;
  maxStatutoryCarryOverUnits: number;
  leaveAlreadyTaken: number;
  netRemainingLeave: number;
  isOvertakenLeave: boolean;
  holidayPayPerUnitPence: number;
  totalEntitlementPayPence: number;
  remainingOrFinalPayPence: number;
  nhsTierLabel: string | null;
}

function round2(value: Decimal | number): number {
  return new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

function roundUpHalfDay(value: number): number {
  return Math.ceil(new Decimal(value).mul(2).toNumber() - 1e-9) / 2;
}

function diffDaysInclusive(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const ms = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(ms / 86_400_000) + 1);
}

export function resolveNationBankHolidays(nation: UkLeaveNation, customCount?: number): number {
  const config = getTaxYearConfig('2026-27').holiday.bankHolidaysByRegion;
  if (nation === 'england-wales') return config.englandWales;
  if (nation === 'scotland') return config.scotland;
  if (nation === 'northern-ireland') return config.northernIreland;
  return Math.max(0, customCount ?? config.englandWales);
}

export function calculateAnnualLeave(input: AnnualLeaveInput): AnnualLeaveResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const {
    statutoryWeeks,
    statutoryDaysFullTimeCap,
    irregularHoursAccrualPercent,
    standardFullTimeHoursPerWeek,
    reg13ACarryOverMaxWeeks,
    nhsAgendaForChangeTiers,
  } = config.holiday;

  const ukNation: UkLeaveNation = input.ukNation ?? 'england-wales';
  const bankHolidays =
    input.bankHolidaysCount !== undefined
      ? Math.max(0, input.bankHolidaysCount)
      : resolveNationBankHolidays(ukNation);
  const bankHolidayTreatment: BankHolidayTreatment = input.bankHolidayTreatment ?? 'included';
  const entitlementScheme: EntitlementScheme = input.entitlementScheme ?? 'statutory';

  // Determine proportion of leave year worked
  let proportionWorked = input.leaveYearFraction ?? 1;
  if (input.employmentMode && input.employmentMode !== 'full-year') {
    if (
      input.leaveYearStartIso &&
      input.leaveYearEndIso &&
      input.workerStartOrLeaveIso
    ) {
      const totalYearDays = Math.max(
        1,
        diffDaysInclusive(input.leaveYearStartIso, input.leaveYearEndIso),
      );
      const workedDays =
        input.employmentMode === 'joiner'
          ? diffDaysInclusive(input.workerStartOrLeaveIso, input.leaveYearEndIso)
          : diffDaysInclusive(input.leaveYearStartIso, input.workerStartOrLeaveIso);
      proportionWorked = Math.min(1, Math.max(0, workedDays / totalYearDays));
    } else if (input.monthsWorkedInYear !== undefined) {
      proportionWorked = Math.min(1, Math.max(0, input.monthsWorkedInYear / 12));
    }
  }

  const fullTimeHoursPerWeek = Math.max(1, input.fullTimeHoursPerWeek ?? standardFullTimeHoursPerWeek);
  const daysPerWeek = Math.max(0, input.daysPerWeek ?? 5);
  const hoursPerWeek = Math.max(0, input.hoursPerWeek ?? fullTimeHoursPerWeek);

  // Determine NHS or contractual full-time base days
  let fullTimeEntitlementDays = statutoryDaysFullTimeCap;
  let nhsTierLabel: string | null = null;
  let effectiveBankHolidayTreatment = bankHolidayTreatment;

  if (entitlementScheme === 'nhs-under-5') {
    fullTimeEntitlementDays = nhsAgendaForChangeTiers.under5YearsDays;
    nhsTierLabel = 'NHS Agenda for Change (<5 years service: 27 days + bank holidays)';
    effectiveBankHolidayTreatment = 'additional';
  } else if (entitlementScheme === 'nhs-5-to-10') {
    fullTimeEntitlementDays = nhsAgendaForChangeTiers.fiveToTenYearsDays;
    nhsTierLabel = 'NHS Agenda for Change (5–10 years service: 29 days + bank holidays)';
    effectiveBankHolidayTreatment = 'additional';
  } else if (entitlementScheme === 'nhs-10-plus') {
    fullTimeEntitlementDays = nhsAgendaForChangeTiers.tenPlusYearsDays;
    nhsTierLabel = 'NHS Agenda for Change (10+ years service: 33 days + bank holidays)';
    effectiveBankHolidayTreatment = 'additional';
  } else if (entitlementScheme === 'custom') {
    fullTimeEntitlementDays = Math.max(0, input.customFullTimeDays ?? statutoryDaysFullTimeCap);
  }

  const payRateUnit: HolidayPayRateUnit = input.payRateUnit ?? 'none';
  const rawPayRatePence = Math.max(0, Math.round(input.payRatePence ?? 0));
  const standardDailyHours =
    daysPerWeek > 0
      ? new Decimal(hoursPerWeek).div(daysPerWeek).toNumber()
      : new Decimal(fullTimeHoursPerWeek).div(5).toNumber();

  function computePayRates(unitLabel: 'days' | 'hours'): number {
    if (payRateUnit === 'none' || rawPayRatePence <= 0) return 0;
    const weeklyHoursForPay = input.basis === 'hours' ? hoursPerWeek : fullTimeHoursPerWeek;
    const effectiveDailyHours =
      input.basis === 'hours'
        ? daysPerWeek > 0
          ? weeklyHoursForPay / daysPerWeek
          : fullTimeHoursPerWeek / 5
        : standardDailyHours;

    if (payRateUnit === 'hourly') {
      return unitLabel === 'hours'
        ? rawPayRatePence
        : roundHalfUpPence(new Decimal(rawPayRatePence).mul(effectiveDailyHours));
    }
    if (payRateUnit === 'daily') {
      return unitLabel === 'days'
        ? rawPayRatePence
        : effectiveDailyHours > 0
          ? roundHalfUpPence(new Decimal(rawPayRatePence).div(effectiveDailyHours))
          : 0;
    }
    // Annual salary -> 52 weeks (260 weekdays / weeklyHoursForPay * 52)
    const weeklyPay = new Decimal(rawPayRatePence).div(52);
    if (unitLabel === 'hours') {
      const denomHours = input.basis === 'irregular-hours' ? fullTimeHoursPerWeek : weeklyHoursForPay;
      return denomHours > 0 ? roundHalfUpPence(weeklyPay.div(denomHours)) : 0;
    }
    const workDays = daysPerWeek > 0 ? daysPerWeek : 5;
    return roundHalfUpPence(weeklyPay.div(workDays));
  }

  const leaveAlreadyTaken = Math.max(0, input.leaveAlreadyTaken ?? 0);
  const carriedOverLeaveApplied = Math.max(0, input.carriedOverLeave ?? 0);

  if (input.basis === 'irregular-hours') {
    const hoursWorked = Math.max(0, input.irregularHoursWorked ?? 0);
    const annualHoursCap = new Decimal(fullTimeHoursPerWeek).mul(statutoryWeeks);
    const rawAccrued = new Decimal(hoursWorked).mul(irregularHoursAccrualPercent);
    const cappedAccrued = rawAccrued.greaterThan(annualHoursCap) ? annualHoursCap : rawAccrued;
    const accrued = round2(cappedAccrued);
    const equivDailyHours = fullTimeHoursPerWeek / 5;
    const equivDays = equivDailyHours > 0 ? round2(new Decimal(accrued).div(equivDailyHours)) : 0;
    const maxStatutoryCarryOverUnits = round2(
      new Decimal(fullTimeHoursPerWeek).mul(reg13ACarryOverMaxWeeks),
    );
    const totalAvailable = new Decimal(accrued).plus(carriedOverLeaveApplied);
    const netRemaining = round2(totalAvailable.minus(leaveAlreadyTaken));
    const payPerHour = computePayRates('hours');

    return {
      basis: 'irregular-hours',
      entitlementScheme: 'statutory',
      statutoryFullYearEntitlement: accrued,
      proRataEntitlement: accrued,
      roundedUpHalfDayEntitlement: accrued,
      equivalentHours: accrued,
      equivalentDays: equivDays,
      fullTimeEquivalentDays: equivDays,
      proRataFtePercent: 100,
      unitLabel: 'hours',
      proportionWorked: 1,
      cappedAtStatutory28Days: rawAccrued.greaterThan(annualHoursCap),
      ukNation,
      bankHolidaysCount: bankHolidays,
      proRataBankHolidays: 0,
      bankHolidayTreatment: effectiveBankHolidayTreatment,
      totalEntitlementWithBankHolidays: accrued,
      remainingIfBankHolidaysIncluded: accrued,
      carriedOverLeaveApplied,
      maxStatutoryCarryOverUnits,
      leaveAlreadyTaken,
      netRemainingLeave: netRemaining,
      isOvertakenLeave: netRemaining < 0,
      holidayPayPerUnitPence: payPerHour,
      totalEntitlementPayPence: roundHalfUpPence(new Decimal(payPerHour).mul(accrued)),
      remainingOrFinalPayPence: roundHalfUpPence(new Decimal(payPerHour).mul(netRemaining)),
      nhsTierLabel: null,
    };
  }

  if (input.basis === 'hours') {
    const fteRatio = fullTimeHoursPerWeek > 0 ? Math.min(1.5, hoursPerWeek / fullTimeHoursPerWeek) : 1;
    let baseFullYearHours: Decimal;
    let cappedHours = false;

    if (entitlementScheme === 'statutory') {
      const rawHours = new Decimal(hoursPerWeek).mul(statutoryWeeks);
      // Statutory cap applies when working >5 days/week (5.6 * hoursPerWeek exceeds 28 * dailyHours)
      if (daysPerWeek > 5) {
        const capHours = new Decimal(hoursPerWeek).div(daysPerWeek).mul(statutoryDaysFullTimeCap);
        cappedHours = rawHours.greaterThan(capHours);
        baseFullYearHours = cappedHours ? capHours : rawHours;
      } else {
        baseFullYearHours = rawHours;
      }
    } else {
      const dailyFullTimeHrs = new Decimal(fullTimeHoursPerWeek).div(5);
      baseFullYearHours = dailyFullTimeHrs.mul(fullTimeEntitlementDays).mul(fteRatio);
    }

    const statutoryFullYearEntitlement = round2(baseFullYearHours);
    const proRataBaseHours = baseFullYearHours.mul(proportionWorked);
    const proRataEntitlement = round2(proRataBaseHours);
    const dailyHrsForBh = daysPerWeek > 0 ? hoursPerWeek / daysPerWeek : fullTimeHoursPerWeek / 5;
    const proRataBankHolidaysHours = round2(
      new Decimal(bankHolidays)
        .mul(dailyHrsForBh)
        .mul(Math.min(1, fteRatio))
        .mul(proportionWorked),
    );
    const totalWithBh =
      effectiveBankHolidayTreatment === 'additional'
        ? round2(new Decimal(proRataEntitlement).plus(proRataBankHolidaysHours))
        : proRataEntitlement;
    const remainingIfBhIncluded = Math.max(
      0,
      round2(new Decimal(proRataEntitlement).minus(proRataBankHolidaysHours)),
    );
    const equivalentDays = dailyHrsForBh > 0 ? round2(new Decimal(totalWithBh).div(dailyHrsForBh)) : 0;
    const maxStatutoryCarryOverUnits = round2(
      new Decimal(hoursPerWeek).mul(reg13ACarryOverMaxWeeks),
    );
    const netRemaining = round2(
      new Decimal(totalWithBh).plus(carriedOverLeaveApplied).minus(leaveAlreadyTaken),
    );
    const payPerHour = computePayRates('hours');

    return {
      basis: 'hours',
      entitlementScheme,
      statutoryFullYearEntitlement,
      proRataEntitlement,
      roundedUpHalfDayEntitlement: totalWithBh,
      equivalentHours: totalWithBh,
      equivalentDays,
      fullTimeEquivalentDays: fullTimeEntitlementDays,
      proRataFtePercent: round2(fteRatio * 100),
      unitLabel: 'hours',
      proportionWorked,
      cappedAtStatutory28Days: cappedHours,
      ukNation,
      bankHolidaysCount: bankHolidays,
      proRataBankHolidays: proRataBankHolidaysHours,
      bankHolidayTreatment: effectiveBankHolidayTreatment,
      totalEntitlementWithBankHolidays: totalWithBh,
      remainingIfBankHolidaysIncluded: remainingIfBhIncluded,
      carriedOverLeaveApplied,
      maxStatutoryCarryOverUnits,
      leaveAlreadyTaken,
      netRemainingLeave: netRemaining,
      isOvertakenLeave: netRemaining < 0,
      holidayPayPerUnitPence: payPerHour,
      totalEntitlementPayPence: roundHalfUpPence(new Decimal(payPerHour).mul(totalWithBh)),
      remainingOrFinalPayPence: roundHalfUpPence(new Decimal(payPerHour).mul(netRemaining)),
      nhsTierLabel,
    };
  }

  // Days mode
  const fteDaysRatio = Math.min(1, daysPerWeek / 5);
  let fullYearDaysDec: Decimal;
  let capped = false;

  if (entitlementScheme === 'statutory') {
    const rawFullYearDays = new Decimal(daysPerWeek).mul(statutoryWeeks);
    capped = rawFullYearDays.greaterThan(statutoryDaysFullTimeCap);
    fullYearDaysDec = capped ? new Decimal(statutoryDaysFullTimeCap) : rawFullYearDays;
  } else {
    fullYearDaysDec = new Decimal(fullTimeEntitlementDays).mul(fteDaysRatio);
  }

  const statutoryFullYearEntitlement = round2(fullYearDaysDec);
  const proRataEntitlement = round2(fullYearDaysDec.mul(proportionWorked));

  const proRataBankHolidays = round2(
    new Decimal(bankHolidays).mul(fteDaysRatio).mul(proportionWorked),
  );

  const totalWithBh =
    effectiveBankHolidayTreatment === 'additional'
      ? round2(new Decimal(proRataEntitlement).plus(proRataBankHolidays))
      : proRataEntitlement;

  const remainingIfBankHolidaysIncluded = Math.max(
    0,
    round2(new Decimal(proRataEntitlement).minus(proRataBankHolidays)),
  );

  const dailyHrs = daysPerWeek > 0 ? fullTimeHoursPerWeek / 5 : 7.5;
  const equivalentHours = round2(new Decimal(totalWithBh).mul(dailyHrs));
  const maxStatutoryCarryOverUnits = round2(
    new Decimal(Math.min(5, daysPerWeek)).mul(reg13ACarryOverMaxWeeks),
  );
  const netRemaining = round2(
    new Decimal(totalWithBh).plus(carriedOverLeaveApplied).minus(leaveAlreadyTaken),
  );
  const payPerDay = computePayRates('days');

  return {
    basis: 'days',
    entitlementScheme,
    statutoryFullYearEntitlement,
    proRataEntitlement,
    roundedUpHalfDayEntitlement: roundUpHalfDay(totalWithBh),
    equivalentHours,
    equivalentDays: totalWithBh,
    fullTimeEquivalentDays: fullTimeEntitlementDays,
    proRataFtePercent: round2(fteDaysRatio * 100),
    unitLabel: 'days',
    proportionWorked,
    cappedAtStatutory28Days: capped,
    ukNation,
    bankHolidaysCount: bankHolidays,
    proRataBankHolidays,
    bankHolidayTreatment: effectiveBankHolidayTreatment,
    totalEntitlementWithBankHolidays: totalWithBh,
    remainingIfBankHolidaysIncluded,
    carriedOverLeaveApplied,
    maxStatutoryCarryOverUnits,
    leaveAlreadyTaken,
    netRemainingLeave: netRemaining,
    isOvertakenLeave: netRemaining < 0,
    holidayPayPerUnitPence: payPerDay,
    totalEntitlementPayPence: roundHalfUpPence(new Decimal(payPerDay).mul(totalWithBh)),
    remainingOrFinalPayPence: roundHalfUpPence(new Decimal(payPerDay).mul(netRemaining)),
    nhsTierLabel,
  };
}
