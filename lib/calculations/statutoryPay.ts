import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';

export type SspEarningsInputMode = 'awe' | 'eight-week-total' | 'annual-salary';
export type SspEmploymentStatus =
  | 'employee'
  | 'worker'
  | 'zero-hours'
  | 'agency'
  | 'self-employed';

export interface SspInput {
  /** Weekly AWE in pence (when mode is 'awe'), 8-week gross total ('eight-week-total'), or annual salary ('annual-salary'). */
  averageWeeklyEarningsPence: number;
  earningsInputMode?: SspEarningsInputMode;
  qualifyingDaysPerWeek: number;
  sickDaysInPeriod: number;
  employmentStatus?: SspEmploymentStatus;
  isLinkedPeriod?: boolean;
  priorLinkedSspWeeksUsed?: number;
  contractualDailySickPayPence?: number;
  taxYearId?: TaxYearId;
}

export interface SspResult {
  eligible: boolean;
  ineligibleReason: string | null;
  employmentStatus: SspEmploymentStatus;
  earningsInputMode: SspEarningsInputMode;
  effectiveAwePence: number;
  eightyPercentAwePence: number;
  statutoryFlatWeeklyPence: number;
  weeklySspPence: number;
  dailySspPence: number;
  qualifyingDaysPerWeek: number;
  sickDaysRequested: number;
  payableDays: number;
  unpaidExcessDays: number;
  totalSspPayablePence: number;
  max28WeekTotalPence: number;
  remainingLinkedWeeksAfterSpell: number;
  cappedAt28Weeks: boolean;
  used80PercentRule: boolean;
  waitingDaysApplied: number;
  contractualTotalPence: number;
  contractualTopUpOverSspPence: number;
  employerCanReclaimSsp: false;
}

export function calculateStatutorySickPay(input: SspInput): SspResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const ssp = config.statutoryPayments;

  const earningsInputMode: SspEarningsInputMode = input.earningsInputMode ?? 'awe';
  const employmentStatus: SspEmploymentStatus = input.employmentStatus ?? 'employee';
  const rawInputPence = Math.max(0, Math.round(input.averageWeeklyEarningsPence));
  const qualifyingDaysPerWeek = Math.min(7, Math.max(1, Math.round(input.qualifyingDaysPerWeek)));
  const sickDaysRequested = Math.max(0, Math.round(input.sickDaysInPeriod));
  const priorLinkedWeeks = input.isLinkedPeriod
    ? Math.min(ssp.sspMaxWeeks, Math.max(0, input.priorLinkedSspWeeksUsed ?? 0))
    : 0;
  const contractualDailyPence = Math.max(0, Math.round(input.contractualDailySickPayPence ?? 0));

  let effectiveAwePence = rawInputPence;
  if (earningsInputMode === 'eight-week-total') {
    effectiveAwePence = roundHalfUpPence(new Decimal(rawInputPence).div(8));
  } else if (earningsInputMode === 'annual-salary') {
    effectiveAwePence = roundHalfUpPence(new Decimal(rawInputPence).div(52));
  }

  const eightyPercentAwePence = roundHalfUpPence(
    new Decimal(effectiveAwePence).mul(ssp.sspEarningsPercentCap),
  );
  const statutoryFlatWeeklyPence = ssp.sspWeeklyRatePence;
  const weeklySspPence = Math.min(statutoryFlatWeeklyPence, eightyPercentAwePence);
  const used80PercentRule = eightyPercentAwePence < statutoryFlatWeeklyPence;
  const dailySspPence = roundHalfUpPence(
    new Decimal(weeklySspPence).div(qualifyingDaysPerWeek),
  );
  const max28WeekTotalPence = weeklySspPence * ssp.sspMaxWeeks;

  const remainingWeeksAvailableBefore = Math.max(0, ssp.sspMaxWeeks - priorLinkedWeeks);
  const maxRemainingQualifyingDays = Math.floor(
    new Decimal(remainingWeeksAvailableBefore).mul(qualifyingDaysPerWeek).toNumber(),
  );

  if (employmentStatus === 'self-employed') {
    return {
      eligible: false,
      ineligibleReason:
        'Self-employed people do not qualify for Statutory Sick Pay (SSP) from an employer. Check Employment and Support Allowance (ESA) or Universal Credit support on GOV.UK.',
      employmentStatus,
      earningsInputMode,
      effectiveAwePence,
      eightyPercentAwePence,
      statutoryFlatWeeklyPence,
      weeklySspPence: 0,
      dailySspPence: 0,
      qualifyingDaysPerWeek,
      sickDaysRequested,
      payableDays: 0,
      unpaidExcessDays: sickDaysRequested,
      totalSspPayablePence: 0,
      max28WeekTotalPence: 0,
      remainingLinkedWeeksAfterSpell: 0,
      cappedAt28Weeks: false,
      used80PercentRule: false,
      waitingDaysApplied: ssp.sspWaitingDays,
      contractualTotalPence: 0,
      contractualTopUpOverSspPence: 0,
      employerCanReclaimSsp: false,
    };
  }

  if (effectiveAwePence <= 0) {
    return {
      eligible: false,
      ineligibleReason: 'Enter positive weekly earnings above £0.00 to calculate 80% of AWE or statutory SSP.',
      employmentStatus,
      earningsInputMode,
      effectiveAwePence: 0,
      eightyPercentAwePence: 0,
      statutoryFlatWeeklyPence,
      weeklySspPence: 0,
      dailySspPence: 0,
      qualifyingDaysPerWeek,
      sickDaysRequested,
      payableDays: 0,
      unpaidExcessDays: sickDaysRequested,
      totalSspPayablePence: 0,
      max28WeekTotalPence: 0,
      remainingLinkedWeeksAfterSpell: remainingWeeksAvailableBefore,
      cappedAt28Weeks: false,
      used80PercentRule: true,
      waitingDaysApplied: ssp.sspWaitingDays,
      contractualTotalPence: contractualDailyPence * sickDaysRequested,
      contractualTopUpOverSspPence: contractualDailyPence * sickDaysRequested,
      employerCanReclaimSsp: false,
    };
  }

  if (sickDaysRequested === 0) {
    return {
      eligible: false,
      ineligibleReason: 'At least 1 qualifying sick day is required before SSP is payable.',
      employmentStatus,
      earningsInputMode,
      effectiveAwePence,
      eightyPercentAwePence,
      statutoryFlatWeeklyPence,
      weeklySspPence,
      dailySspPence,
      qualifyingDaysPerWeek,
      sickDaysRequested: 0,
      payableDays: 0,
      unpaidExcessDays: 0,
      totalSspPayablePence: 0,
      max28WeekTotalPence,
      remainingLinkedWeeksAfterSpell: remainingWeeksAvailableBefore,
      cappedAt28Weeks: false,
      used80PercentRule,
      waitingDaysApplied: ssp.sspWaitingDays,
      contractualTotalPence: 0,
      contractualTopUpOverSspPence: 0,
      employerCanReclaimSsp: false,
    };
  }

  if (maxRemainingQualifyingDays <= 0) {
    return {
      eligible: false,
      ineligibleReason:
        'Maximum 28-week SSP entitlement has already been exhausted in linked sickness spells within the last 8 weeks.',
      employmentStatus,
      earningsInputMode,
      effectiveAwePence,
      eightyPercentAwePence,
      statutoryFlatWeeklyPence,
      weeklySspPence,
      dailySspPence,
      qualifyingDaysPerWeek,
      sickDaysRequested,
      payableDays: 0,
      unpaidExcessDays: sickDaysRequested,
      totalSspPayablePence: 0,
      max28WeekTotalPence,
      remainingLinkedWeeksAfterSpell: 0,
      cappedAt28Weeks: true,
      used80PercentRule,
      waitingDaysApplied: ssp.sspWaitingDays,
      contractualTotalPence: contractualDailyPence * sickDaysRequested,
      contractualTopUpOverSspPence: contractualDailyPence * sickDaysRequested,
      employerCanReclaimSsp: false,
    };
  }

  const afterWaitingDays = Math.max(0, sickDaysRequested - ssp.sspWaitingDays);
  const payableDays = Math.min(afterWaitingDays, maxRemainingQualifyingDays);
  const unpaidExcessDays = Math.max(0, afterWaitingDays - payableDays);
  const cappedAt28Weeks = afterWaitingDays > maxRemainingQualifyingDays;

  const totalSspPayablePence = roundHalfUpPence(
    new Decimal(weeklySspPence).mul(payableDays).div(qualifyingDaysPerWeek),
  );

  const weeksUsedNow = new Decimal(payableDays).div(qualifyingDaysPerWeek);
  const remainingLinkedWeeksAfterSpell = Math.max(
    0,
    new Decimal(remainingWeeksAvailableBefore)
      .minus(weeksUsedNow)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber(),
  );

  const contractualTotalPence = contractualDailyPence * sickDaysRequested;
  const contractualTopUpOverSspPence = Math.max(0, contractualTotalPence - totalSspPayablePence);

  return {
    eligible: payableDays > 0,
    ineligibleReason: null,
    employmentStatus,
    earningsInputMode,
    effectiveAwePence,
    eightyPercentAwePence,
    statutoryFlatWeeklyPence,
    weeklySspPence,
    dailySspPence,
    qualifyingDaysPerWeek,
    sickDaysRequested,
    payableDays,
    unpaidExcessDays,
    totalSspPayablePence,
    max28WeekTotalPence,
    remainingLinkedWeeksAfterSpell,
    cappedAt28Weeks,
    used80PercentRule,
    waitingDaysApplied: ssp.sspWaitingDays,
    contractualTotalPence,
    contractualTopUpOverSspPence,
    employerCanReclaimSsp: false,
  };
}

export type SmpEarningsInputMode = 'awe' | 'eight-week-total' | 'monthly-salary' | 'annual-salary';
export type SmpEmploymentStatus = 'employee' | 'agency' | 'self-employed';

export interface MaternityQualifyingDates {
  dueDateIso: string;
  expectedWeekStartIso: string;
  expectedWeekEndIso: string;
  qualifyingWeekStartIso: string;
  qualifyingWeekEndIso: string;
  mustBeEmployedSinceIso: string;
  earliestSmpStartIso: string;
  noticeDeadlineIso: string;
}

function parseUtcIsoDate(iso?: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [yStr, mStr, dStr] = iso.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return null;
  }
  return date;
}

function addUtcDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function formatUtcIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Computes official GOV.UK Expected Week of Childbirth (Sunday–Saturday),
 * Qualifying Week (15th week before EWC), 26-week continuous service start deadline,
 * and earliest SMP start date (11 weeks before EWC).
 */
export function calculateMaternityQualifyingDates(
  dueDateIso?: string,
): MaternityQualifyingDates | null {
  const due = parseUtcIsoDate(dueDateIso);
  if (!due) return null;

  const dayOfWeek = due.getUTCDay(); // 0 = Sunday, 6 = Saturday
  const expectedWeekStart = addUtcDays(due, -dayOfWeek);
  const expectedWeekEnd = addUtcDays(expectedWeekStart, 6);
  const qualifyingWeekStart = addUtcDays(expectedWeekStart, -15 * 7);
  const qualifyingWeekEnd = addUtcDays(qualifyingWeekStart, 6);
  const mustBeEmployedSince = addUtcDays(qualifyingWeekEnd, -25 * 7);
  const earliestSmpStart = addUtcDays(expectedWeekStart, -11 * 7);

  return {
    dueDateIso: formatUtcIsoDate(due),
    expectedWeekStartIso: formatUtcIsoDate(expectedWeekStart),
    expectedWeekEndIso: formatUtcIsoDate(expectedWeekEnd),
    qualifyingWeekStartIso: formatUtcIsoDate(qualifyingWeekStart),
    qualifyingWeekEndIso: formatUtcIsoDate(qualifyingWeekEnd),
    mustBeEmployedSinceIso: formatUtcIsoDate(mustBeEmployedSince),
    earliestSmpStartIso: formatUtcIsoDate(earliestSmpStart),
    noticeDeadlineIso: formatUtcIsoDate(qualifyingWeekEnd),
  };
}

export interface SmpInput {
  /** Weekly AWE in pence ('awe'), 8-week gross total ('eight-week-total'), monthly salary ('monthly-salary'), or annual salary ('annual-salary'). */
  averageWeeklyEarningsPence: number;
  earningsInputMode?: SmpEarningsInputMode;
  employmentStatus?: SmpEmploymentStatus;
  weeksOfMaternityLeave: number; // up to 39 paid weeks
  totalLeaveWeeks?: number; // up to 52 total statutory maternity leave weeks
  continuousService26WeeksByQualifyingWeek: boolean;
  dueDateIso?: string;
  taxYearId?: TaxYearId;
}

export interface SmpResult {
  eligible: boolean;
  ineligibleReason: string | null;
  employmentStatus: SmpEmploymentStatus;
  earningsInputMode: SmpEarningsInputMode;
  effectiveAwePence: number;
  lowerEarningsLimitWeeklyPence: number;
  meetsEarningsThreshold: boolean;
  meetsServiceThreshold: boolean;
  statutoryStandardWeeklyPence: number;
  ninetyPercentAwePence: number;
  used90PercentCapInPhase2: boolean;
  paidWeeksRequested: number;
  totalLeaveWeeks: number;
  unpaidLeaveWeeks: number;
  firstSixWeeksCount: number;
  firstSixWeeksWeeklyPence: number;
  firstSixWeeksTotalPence: number;
  remainingWeeksCount: number;
  remainingWeeksWeeklyPence: number;
  remainingWeeksTotalPence: number;
  totalGrossSmpPence: number;
  averageWeeklyOverPaidWeeksPence: number;
  averageWeeklyOverLeavePence: number;
  averageMonthlyEquivalentPaidPence: number;
  qualifyingDates: MaternityQualifyingDates | null;
}

export function calculateStatutoryMaternityPay(input: SmpInput): SmpResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const smp = config.statutoryPayments;

  const earningsInputMode: SmpEarningsInputMode = input.earningsInputMode ?? 'awe';
  const employmentStatus: SmpEmploymentStatus = input.employmentStatus ?? 'employee';
  const rawInputPence = Math.max(0, Math.round(input.averageWeeklyEarningsPence));
  const totalPaidWeeksRequested = Math.min(
    smp.smpTotalWeeks,
    Math.max(0, Math.round(input.weeksOfMaternityLeave)),
  );
  const totalLeaveWeeks = Math.min(
    52,
    Math.max(totalPaidWeeksRequested, Math.round(input.totalLeaveWeeks ?? 52)),
  );
  const unpaidLeaveWeeks = Math.max(0, totalLeaveWeeks - totalPaidWeeksRequested);

  let effectiveAwePence = rawInputPence;
  if (earningsInputMode === 'eight-week-total') {
    effectiveAwePence = roundHalfUpPence(new Decimal(rawInputPence).div(8));
  } else if (earningsInputMode === 'monthly-salary') {
    effectiveAwePence = roundHalfUpPence(new Decimal(rawInputPence).mul(12).div(52));
  } else if (earningsInputMode === 'annual-salary') {
    effectiveAwePence = roundHalfUpPence(new Decimal(rawInputPence).div(52));
  }

  const qualifyingDates = calculateMaternityQualifyingDates(input.dueDateIso);
  const meetsEarningsThreshold = effectiveAwePence >= smp.smpLowerEarningsLimitWeeklyPence;
  const meetsServiceThreshold =
    employmentStatus !== 'self-employed' && input.continuousService26WeeksByQualifyingWeek;

  const ninetyPercentAwe = roundHalfUpPence(
    new Decimal(effectiveAwePence).mul(smp.smpFirstSixWeeksRate),
  );
  const statutoryStandardWeeklyPence = smp.smpStatutoryWeeklyRatePence;
  const used90PercentCapInPhase2 = ninetyPercentAwe < statutoryStandardWeeklyPence;

  const zeroIneligibleResult = (ineligibleReason: string): SmpResult => ({
    eligible: false,
    ineligibleReason,
    employmentStatus,
    earningsInputMode,
    effectiveAwePence,
    lowerEarningsLimitWeeklyPence: smp.smpLowerEarningsLimitWeeklyPence,
    meetsEarningsThreshold,
    meetsServiceThreshold,
    statutoryStandardWeeklyPence,
    ninetyPercentAwePence: ninetyPercentAwe,
    used90PercentCapInPhase2,
    paidWeeksRequested: totalPaidWeeksRequested,
    totalLeaveWeeks,
    unpaidLeaveWeeks,
    firstSixWeeksCount: 0,
    firstSixWeeksWeeklyPence: 0,
    firstSixWeeksTotalPence: 0,
    remainingWeeksCount: 0,
    remainingWeeksWeeklyPence: 0,
    remainingWeeksTotalPence: 0,
    totalGrossSmpPence: 0,
    averageWeeklyOverPaidWeeksPence: 0,
    averageWeeklyOverLeavePence: 0,
    averageMonthlyEquivalentPaidPence: 0,
    qualifyingDates,
  });

  if (employmentStatus === 'self-employed') {
    return zeroIneligibleResult(
      'Self-employed workers do not qualify for Statutory Maternity Pay (SMP) from an employer. Check Maternity Allowance on GOV.UK instead.',
    );
  }

  if (!input.continuousService26WeeksByQualifyingWeek) {
    return zeroIneligibleResult(
      'Requires at least 26 weeks of continuous employment with the same employer continuing into the Qualifying Week (15th week before the baby is due). You may qualify for Maternity Allowance via GOV.UK instead.',
    );
  }

  if (!meetsEarningsThreshold) {
    return zeroIneligibleResult(
      `Average weekly earnings must be at least £${(smp.smpLowerEarningsLimitWeeklyPence / 100).toFixed(2)} per week (Lower Earnings Limit for 2026/27). If your earnings are lower, check Maternity Allowance on GOV.UK.`,
    );
  }

  if (totalPaidWeeksRequested <= 0) {
    return zeroIneligibleResult('Select between 1 and 39 paid SMP weeks.');
  }

  const firstSixWeeksCount = Math.min(6, totalPaidWeeksRequested);
  const remainingWeeksCount = Math.max(0, totalPaidWeeksRequested - 6);

  const firstSixWeeksTotalPence = ninetyPercentAwe * firstSixWeeksCount;
  const remainingWeeksWeeklyPence = Math.min(statutoryStandardWeeklyPence, ninetyPercentAwe);
  const remainingWeeksTotalPence = remainingWeeksWeeklyPence * remainingWeeksCount;
  const totalGrossSmpPence = firstSixWeeksTotalPence + remainingWeeksTotalPence;

  const averageWeeklyOverPaidWeeksPence = roundHalfUpPence(
    new Decimal(totalGrossSmpPence).div(totalPaidWeeksRequested),
  );
  const averageWeeklyOverLeavePence =
    totalLeaveWeeks > 0
      ? roundHalfUpPence(new Decimal(totalGrossSmpPence).div(totalLeaveWeeks))
      : 0;
  const averageMonthlyEquivalentPaidPence = roundHalfUpPence(
    new Decimal(averageWeeklyOverPaidWeeksPence).mul(52).div(12),
  );

  return {
    eligible: true,
    ineligibleReason: null,
    employmentStatus,
    earningsInputMode,
    effectiveAwePence,
    lowerEarningsLimitWeeklyPence: smp.smpLowerEarningsLimitWeeklyPence,
    meetsEarningsThreshold,
    meetsServiceThreshold,
    statutoryStandardWeeklyPence,
    ninetyPercentAwePence: ninetyPercentAwe,
    used90PercentCapInPhase2,
    paidWeeksRequested: totalPaidWeeksRequested,
    totalLeaveWeeks,
    unpaidLeaveWeeks,
    firstSixWeeksCount,
    firstSixWeeksWeeklyPence: ninetyPercentAwe,
    firstSixWeeksTotalPence,
    remainingWeeksCount,
    remainingWeeksWeeklyPence,
    remainingWeeksTotalPence,
    totalGrossSmpPence,
    averageWeeklyOverPaidWeeksPence,
    averageWeeklyOverLeavePence,
    averageMonthlyEquivalentPaidPence,
    qualifyingDates,
  };
}

export type RedundancyJurisdiction = 'gb' | 'ni';
export type RedundancyPayInputMode = 'weekly' | 'twelve-week-total' | 'monthly' | 'annual';

export interface RedundancyInput {
  ageAtDismissal: number;
  completeYearsOfService: number;
  grossWeeklyPayPence: number;
  payInputMode?: RedundancyPayInputMode;
  payInputAmountPence?: number;
  jurisdiction?: RedundancyJurisdiction;
  contractualEnhancedPayPence?: number;
  noticePayPence?: number;
  holidayPayPence?: number;
  taxYearId?: TaxYearId;
}

export interface RedundancyResult {
  eligible: boolean;
  ineligibleReason: string | null;
  jurisdiction: RedundancyJurisdiction;
  weeklyPayCapPence: number;
  maxStatutoryPayoutPence: number;
  maxYearsService: number;
  rawYearsOfService: number;
  isServiceCapped: boolean;
  cappedYearsOfService: number;
  uncappedWeeklyPayPence: number;
  isWeeklyPayCapped: boolean;
  cappedWeeklyPayPence: number;
  monthlyEquivalentUncappedPence: number;
  annualEquivalentUncappedPence: number;
  yearsUnder22: number;
  years22To40: number;
  years41Plus: number;
  weeksUnder22: number;
  weeks22To40: number;
  weeks41Plus: number;
  amountUnder22Pence: number;
  amount22To40Pence: number;
  amount41PlusPence: number;
  totalMultiplierWeeks: number;
  statutoryRedundancyPayPence: number;
  statutoryNoticeWeeks: number;
  contractualEnhancedPayPence: number;
  totalRedundancyCompensationPence: number;
  taxFreeTerminationLimitPence: number;
  taxFreeRedundancyPortionPence: number;
  taxableExcessOver30kPence: number;
  isWithinTaxFreeLimit: boolean;
  noticePayPence: number;
  holidayPayPence: number;
  ageServiceConsistencyWarning: string | null;
}

export function deriveWeeklyPayPenceFromMode(
  amountPence: number,
  mode: RedundancyPayInputMode,
): number {
  const safeAmount = Math.max(0, Math.round(amountPence));
  if (mode === 'twelve-week-total') {
    return roundHalfUpPence(new Decimal(safeAmount).div(12));
  }
  if (mode === 'monthly') {
    return roundHalfUpPence(new Decimal(safeAmount).mul(12).div(52));
  }
  if (mode === 'annual') {
    return roundHalfUpPence(new Decimal(safeAmount).div(52));
  }
  return safeAmount;
}

export function calculateStatutoryRedundancy(input: RedundancyInput): RedundancyResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const red = config.redundancy;
  const jurisdiction: RedundancyJurisdiction = input.jurisdiction ?? 'gb';
  const weeklyPayCapPence =
    jurisdiction === 'ni' ? red.niWeeklyPayCapPence : red.weeklyPayCapPence;
  const maxStatutoryPayoutPence =
    jurisdiction === 'ni' ? red.niMaxStatutoryPayoutPence : red.maxStatutoryPayoutPence;

  const age = Math.max(16, Math.floor(input.ageAtDismissal));
  const years = Math.max(0, Math.floor(input.completeYearsOfService));
  const rawWeeklyPay =
    input.payInputAmountPence !== undefined && input.payInputMode
      ? deriveWeeklyPayPenceFromMode(input.payInputAmountPence, input.payInputMode)
      : Math.max(0, Math.round(input.grossWeeklyPayPence));

  const contractualEnhancedPayPence = Math.max(
    0,
    Math.round(input.contractualEnhancedPayPence ?? 0),
  );
  const noticePayPence = Math.max(0, Math.round(input.noticePayPence ?? 0));
  const holidayPayPence = Math.max(0, Math.round(input.holidayPayPence ?? 0));

  const monthlyEquivalentUncappedPence = roundHalfUpPence(
    new Decimal(rawWeeklyPay).mul(52).div(12),
  );
  const annualEquivalentUncappedPence = rawWeeklyPay * 52;
  const cappedWeeklyPayPence = Math.min(rawWeeklyPay, weeklyPayCapPence);
  const isWeeklyPayCapped = rawWeeklyPay > weeklyPayCapPence;
  const statutoryNoticeWeeks = years >= 12 ? 12 : years >= 2 ? years : 1;
  const ageServiceConsistencyWarning =
    years > 0 && age - years < 16
      ? 'Years of service imply starting work before age 16; double-check your redundancy age and continuous service years.'
      : null;

  if (years < 2) {
    const totalRedundancyCompensationPence = contractualEnhancedPayPence;
    const taxFreeRedundancyPortionPence = Math.min(
      totalRedundancyCompensationPence,
      red.taxFreeTerminationLimitPence,
    );
    const taxableExcessOver30kPence = Math.max(
      0,
      totalRedundancyCompensationPence - red.taxFreeTerminationLimitPence,
    );

    return {
      eligible: false,
      ineligibleReason:
        'Statutory redundancy pay requires at least 2 complete years of continuous service.',
      jurisdiction,
      weeklyPayCapPence,
      maxStatutoryPayoutPence,
      maxYearsService: red.maxYearsService,
      rawYearsOfService: years,
      isServiceCapped: false,
      cappedYearsOfService: years,
      uncappedWeeklyPayPence: rawWeeklyPay,
      isWeeklyPayCapped,
      cappedWeeklyPayPence,
      monthlyEquivalentUncappedPence,
      annualEquivalentUncappedPence,
      yearsUnder22: 0,
      years22To40: 0,
      years41Plus: 0,
      weeksUnder22: 0,
      weeks22To40: 0,
      weeks41Plus: 0,
      amountUnder22Pence: 0,
      amount22To40Pence: 0,
      amount41PlusPence: 0,
      totalMultiplierWeeks: 0,
      statutoryRedundancyPayPence: 0,
      statutoryNoticeWeeks,
      contractualEnhancedPayPence,
      totalRedundancyCompensationPence,
      taxFreeTerminationLimitPence: red.taxFreeTerminationLimitPence,
      taxFreeRedundancyPortionPence,
      taxableExcessOver30kPence,
      isWithinTaxFreeLimit:
        totalRedundancyCompensationPence <= red.taxFreeTerminationLimitPence,
      noticePayPence,
      holidayPayPence,
      ageServiceConsistencyWarning,
    };
  }

  const isServiceCapped = years > red.maxYearsService;
  const cappedYearsOfService = Math.min(years, red.maxYearsService);

  let yearsUnder22 = 0;
  let years22To40 = 0;
  let years41Plus = 0;

  for (let i = 0; i < cappedYearsOfService; i++) {
    const ageDuringYear = age - 1 - i;
    if (ageDuringYear >= 41) {
      years41Plus += 1;
    } else if (ageDuringYear >= 22) {
      years22To40 += 1;
    } else {
      yearsUnder22 += 1;
    }
  }

  const weeksUnder22 = new Decimal(yearsUnder22).mul(red.under22Multiplier).toNumber();
  const weeks22To40 = new Decimal(years22To40).mul(red.age22To40Multiplier).toNumber();
  const weeks41Plus = new Decimal(years41Plus).mul(red.age41PlusMultiplier).toNumber();
  const totalMultiplierWeeks = new Decimal(weeksUnder22)
    .plus(weeks22To40)
    .plus(weeks41Plus)
    .toNumber();

  const amountUnder22Pence = roundHalfUpPence(new Decimal(cappedWeeklyPayPence).mul(weeksUnder22));
  const amount22To40Pence = roundHalfUpPence(new Decimal(cappedWeeklyPayPence).mul(weeks22To40));
  const amount41PlusPence = roundHalfUpPence(new Decimal(cappedWeeklyPayPence).mul(weeks41Plus));

  const statutoryRedundancyPayPence = Math.min(
    maxStatutoryPayoutPence,
    roundHalfUpPence(new Decimal(cappedWeeklyPayPence).mul(totalMultiplierWeeks)),
  );

  const totalRedundancyCompensationPence = Math.max(
    statutoryRedundancyPayPence,
    contractualEnhancedPayPence,
  );
  const taxFreeRedundancyPortionPence = Math.min(
    totalRedundancyCompensationPence,
    red.taxFreeTerminationLimitPence,
  );
  const taxableExcessOver30kPence = Math.max(
    0,
    totalRedundancyCompensationPence - red.taxFreeTerminationLimitPence,
  );

  return {
    eligible: true,
    ineligibleReason: null,
    jurisdiction,
    weeklyPayCapPence,
    maxStatutoryPayoutPence,
    maxYearsService: red.maxYearsService,
    rawYearsOfService: years,
    isServiceCapped,
    cappedYearsOfService,
    uncappedWeeklyPayPence: rawWeeklyPay,
    isWeeklyPayCapped,
    cappedWeeklyPayPence,
    monthlyEquivalentUncappedPence,
    annualEquivalentUncappedPence,
    yearsUnder22,
    years22To40,
    years41Plus,
    weeksUnder22,
    weeks22To40,
    weeks41Plus,
    amountUnder22Pence,
    amount22To40Pence,
    amount41PlusPence,
    totalMultiplierWeeks,
    statutoryRedundancyPayPence,
    statutoryNoticeWeeks,
    contractualEnhancedPayPence,
    totalRedundancyCompensationPence,
    taxFreeTerminationLimitPence: red.taxFreeTerminationLimitPence,
    taxFreeRedundancyPortionPence,
    taxableExcessOver30kPence,
    isWithinTaxFreeLimit:
      totalRedundancyCompensationPence <= red.taxFreeTerminationLimitPence,
    noticePayPence,
    holidayPayPence,
    ageServiceConsistencyWarning,
  };
}
