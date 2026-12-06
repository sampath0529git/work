import type { AutoEnrolmentPensionConfig, EvBikConfig } from '../types';

export const PENSION_CONFIG_2026_27: AutoEnrolmentPensionConfig = {
  lowerQualifyingEarningsAnnualPence: 6_240_00,
  upperQualifyingEarningsAnnualPence: 50_270_00,
  automaticEnrolmentTriggerAnnualPence: 10_000_00,
  minimumEmployeePercent: 0.05,
  minimumEmployerPercent: 0.03,
  minimumTotalPercent: 0.08,
  annualAllowancePence: 60_000_00,
  lumpSumAllowancePence: 268_275_00,
  minimumPensionAgeCurrent: 55,
  minimumPensionAgeFrom2028: 57,
  newStatePensionWeeklyPence: 241_30,
  newStatePensionAnnualPence: 12_547_60,
  basicStatePensionWeeklyPence: 184_90,
  cappedDrawdownMaxPercent: 150,
  teachersPensionTiersEW: [
    { maxAnnualSalaryPence: 36_198_99, rate: 0.074 },
    { maxAnnualSalaryPence: 48_727_99, rate: 0.089 },
    { maxAnnualSalaryPence: 57_776_99, rate: 0.099 },
    { maxAnnualSalaryPence: 76_572_99, rate: 0.105 },
    { maxAnnualSalaryPence: 104_413_99, rate: 0.116 },
    { maxAnnualSalaryPence: null, rate: 0.12 },
  ],
  nhsPensionTiersEngland: [
    { maxAnnualSalaryPence: 13_259_99, rate: 0.052 },
    { maxAnnualSalaryPence: 28_854_99, rate: 0.065 },
    { maxAnnualSalaryPence: 35_155_99, rate: 0.083 },
    { maxAnnualSalaryPence: 52_778_99, rate: 0.098 },
    { maxAnnualSalaryPence: 67_668_99, rate: 0.107 },
    { maxAnnualSalaryPence: null, rate: 0.125 },
  ],
};

export const EV_BIK_2026_27: EvBikConfig = {
  zeroEmissionRate: 0.04,
};
