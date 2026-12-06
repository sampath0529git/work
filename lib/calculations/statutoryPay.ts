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

export interface SmpInput {
  averageWeeklyEarningsPence: number;
  weeksOfMaternityLeave: number; // up to 39 paid weeks
  continuousService26WeeksByQualifyingWeek: boolean;
  taxYearId?: TaxYearId;
}

export interface SmpResult {
  eligible: boolean;
  ineligibleReason: string | null;
  firstSixWeeksWeeklyPence: number;
  firstSixWeeksTotalPence: number;
  remainingWeeksCount: number;
  remainingWeeksWeeklyPence: number;
  remainingWeeksTotalPence: number;
  totalGrossSmpPence: number;
}

export function calculateStatutoryMaternityPay(input: SmpInput): SmpResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const smp = config.statutoryPayments;
  const awe = Math.max(0, Math.round(input.averageWeeklyEarningsPence));
  const totalPaidWeeksRequested = Math.min(
    smp.smpTotalWeeks,
    Math.max(0, Math.round(input.weeksOfMaternityLeave)),
  );

  if (!input.continuousService26WeeksByQualifyingWeek) {
    return {
      eligible: false,
      ineligibleReason:
        'Requires at least 26 weeks of continuous employment with the same employer by the qualifying week (15th week before the baby is due).',
      firstSixWeeksWeeklyPence: 0,
      firstSixWeeksTotalPence: 0,
      remainingWeeksCount: 0,
      remainingWeeksWeeklyPence: 0,
      remainingWeeksTotalPence: 0,
      totalGrossSmpPence: 0,
    };
  }

  if (awe < smp.smpLowerEarningsLimitWeeklyPence) {
    return {
      eligible: false,
      ineligibleReason: `Average weekly earnings must be at least £${(smp.smpLowerEarningsLimitWeeklyPence / 100).toFixed(2)} per week (Lower Earnings Limit for 2026/27).`,
      firstSixWeeksWeeklyPence: 0,
      firstSixWeeksTotalPence: 0,
      remainingWeeksCount: 0,
      remainingWeeksWeeklyPence: 0,
      remainingWeeksTotalPence: 0,
      totalGrossSmpPence: 0,
    };
  }

  const ninetyPercentAwe = roundHalfUpPence(new Decimal(awe).mul(smp.smpFirstSixWeeksRate));
  const phase1Weeks = Math.min(6, totalPaidWeeksRequested);
  const phase2Weeks = Math.max(0, totalPaidWeeksRequested - 6);

  const firstSixWeeksTotalPence = ninetyPercentAwe * phase1Weeks;
  const remainingWeeksWeeklyPence = Math.min(smp.smpStatutoryWeeklyRatePence, ninetyPercentAwe);
  const remainingWeeksTotalPence = remainingWeeksWeeklyPence * phase2Weeks;

  return {
    eligible: true,
    ineligibleReason: null,
    firstSixWeeksWeeklyPence: ninetyPercentAwe,
    firstSixWeeksTotalPence,
    remainingWeeksCount: phase2Weeks,
    remainingWeeksWeeklyPence,
    remainingWeeksTotalPence,
    totalGrossSmpPence: firstSixWeeksTotalPence + remainingWeeksTotalPence,
  };
}

export interface RedundancyInput {
  ageAtDismissal: number;
  completeYearsOfService: number;
  grossWeeklyPayPence: number;
  taxYearId?: TaxYearId;
}

export interface RedundancyResult {
  eligible: boolean;
  ineligibleReason: string | null;
  cappedYearsOfService: number;
  cappedWeeklyPayPence: number;
  yearsUnder22: number;
  years22To40: number;
  years41Plus: number;
  totalMultiplierWeeks: number;
  statutoryRedundancyPayPence: number;
  isWithinTaxFreeLimit: boolean;
}

export function calculateStatutoryRedundancy(input: RedundancyInput): RedundancyResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const red = config.redundancy;

  const age = Math.max(16, Math.floor(input.ageAtDismissal));
  const years = Math.max(0, Math.floor(input.completeYearsOfService));
  const rawWeeklyPay = Math.max(0, Math.round(input.grossWeeklyPayPence));

  if (years < 2) {
    return {
      eligible: false,
      ineligibleReason:
        'Statutory redundancy pay requires at least 2 complete years of continuous service.',
      cappedYearsOfService: years,
      cappedWeeklyPayPence: Math.min(rawWeeklyPay, red.weeklyPayCapPence),
      yearsUnder22: 0,
      years22To40: 0,
      years41Plus: 0,
      totalMultiplierWeeks: 0,
      statutoryRedundancyPayPence: 0,
      isWithinTaxFreeLimit: true,
    };
  }

  const cappedYearsOfService = Math.min(years, red.maxYearsService);
  const cappedWeeklyPayPence = Math.min(rawWeeklyPay, red.weeklyPayCapPence);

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

  const totalMultiplierWeeks = new Decimal(yearsUnder22)
    .mul(red.under22Multiplier)
    .plus(new Decimal(years22To40).mul(red.age22To40Multiplier))
    .plus(new Decimal(years41Plus).mul(red.age41PlusMultiplier))
    .toNumber();

  const statutoryRedundancyPayPence = roundHalfUpPence(
    new Decimal(cappedWeeklyPayPence).mul(totalMultiplierWeeks),
  );

  return {
    eligible: true,
    ineligibleReason: null,
    cappedYearsOfService,
    cappedWeeklyPayPence,
    yearsUnder22,
    years22To40,
    years41Plus,
    totalMultiplierWeeks,
    statutoryRedundancyPayPence,
    isWithinTaxFreeLimit: statutoryRedundancyPayPence <= red.taxFreeTerminationLimitPence,
  };
}
