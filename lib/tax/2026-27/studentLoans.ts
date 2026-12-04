import type { StudentLoanPlanConfig, StudentLoanPlanId } from '../types';

export const STUDENT_LOANS_2026_27: Record<StudentLoanPlanId, StudentLoanPlanConfig> = {
  plan1: {
    id: 'plan1',
    label: 'Plan 1',
    annualThresholdPence: 26_900_00,
    monthlyThresholdPence: 2_241_66,
    weeklyThresholdPence: 517_30,
    rate: 0.09,
  },
  plan2: {
    id: 'plan2',
    label: 'Plan 2',
    annualThresholdPence: 29_385_00,
    monthlyThresholdPence: 2_448_75,
    weeklyThresholdPence: 565_09,
    rate: 0.09,
  },
  plan4: {
    id: 'plan4',
    label: 'Plan 4 (Scotland)',
    annualThresholdPence: 33_795_00,
    monthlyThresholdPence: 2_816_25,
    weeklyThresholdPence: 649_90,
    rate: 0.09,
  },
  plan5: {
    id: 'plan5',
    label: 'Plan 5',
    annualThresholdPence: 25_000_00,
    monthlyThresholdPence: 2_083_33,
    weeklyThresholdPence: 480_76,
    rate: 0.09,
  },
  postgrad: {
    id: 'postgrad',
    label: 'Postgraduate Loan',
    annualThresholdPence: 21_000_00,
    monthlyThresholdPence: 1_750_00,
    weeklyThresholdPence: 403_84,
    rate: 0.06,
  },
};
