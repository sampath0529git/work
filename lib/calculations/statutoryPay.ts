import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';

export interface SspInput {
  averageWeeklyEarningsPence: number;
  qualifyingDaysPerWeek: number;
  sickDaysInPeriod: number;
  taxYearId?: TaxYearId;
}

export interface SspResult {
  eligible: boolean;
  weeklySspPence: number;
  dailySspPence: number;
  totalSspPayablePence: number;
  used80PercentRule: boolean;
  waitingDaysApplied: number;
}

export function calculateStatutorySickPay(input: SspInput): SspResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const ssp = config.statutoryPayments;

  const awe = Math.max(0, Math.round(input.averageWeeklyEarningsPence));
  const qualifyingDaysPerWeek = Math.min(7, Math.max(1, Math.round(input.qualifyingDaysPerWeek)));
  const sickDays = Math.max(0, Math.round(input.sickDaysInPeriod));

  const eightyPercentAwe = roundHalfUpPence(new Decimal(awe).mul(ssp.sspEarningsPercentCap));
  const weeklySspPence = Math.min(ssp.sspWeeklyRatePence, eightyPercentAwe);
  const used80PercentRule = eightyPercentAwe < ssp.sspWeeklyRatePence;
  const eligible = awe > 0 && sickDays > 0;

  const dailySspPence = roundHalfUpPence(
    new Decimal(weeklySspPence).div(qualifyingDaysPerWeek),
  );
  const payableDays = Math.max(0, sickDays - ssp.sspWaitingDays);
  const totalSspPayablePence = roundHalfUpPence(
    new Decimal(weeklySspPence).mul(payableDays).div(qualifyingDaysPerWeek),
  );

  return {
    eligible,
    weeklySspPence,
    dailySspPence,
    totalSspPayablePence,
    used80PercentRule,
    waitingDaysApplied: ssp.sspWaitingDays,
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
