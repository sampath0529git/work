import { z } from 'zod';

const nonNegativeMoney = z.coerce
  .number({ message: 'Please enter a valid number' })
  .min(0, 'Amount cannot be negative')
  .max(10_000_000, 'Amount must be £10,000,000 or less');

export const regionSchema = z.enum(['rUK', 'scotland']);
export const undergradPlanSchema = z.enum(['none', 'plan1', 'plan2', 'plan4', 'plan5']);
export const pensionMethodSchema = z.enum([
  'none',
  'salary-sacrifice',
  'net-pay',
  'relief-at-source',
]);
export const employerNiCategorySchema = z.enum(['A', 'M', 'H', 'V']);

export const takeHomePaySchema = z.object({
  annualSalary: nonNegativeMoney,
  annualBonus: nonNegativeMoney.default(0),
  region: regionSchema.default('rUK'),
  taxCode: z.string().trim().max(12).default('1257L'),
  pensionMethod: pensionMethodSchema.default('none'),
  employeePensionPercent: z.coerce.number().min(0).max(100).default(5),
  undergradPlan: undergradPlanSchema.default('none'),
  hasPostgradLoan: z.boolean().default(false),
});

export const hourlyWageSchema = z.object({
  hourlyRate: z.coerce.number().min(0).max(5_000),
  hoursPerDay: z.coerce.number().min(0.5).max(24),
  daysPerWeek: z.coerce.number().min(1).max(7),
  weeksPerYear: z.coerce.number().min(1).max(52),
});

export const salaryToHourlySchema = z.object({
  annualSalary: nonNegativeMoney,
  annualBonus: nonNegativeMoney.default(0),
  hoursPerWeek: z.coerce.number().min(0.5, 'Weekly hours must be at least 0.5').max(168, 'Weekly hours cannot exceed 168'),
  daysPerWeek: z.coerce.number().min(1, 'Working days must be between 1 and 7').max(7, 'Working days must be between 1 and 7').default(5),
  paidWeeksPerYear: z.coerce.number().min(1, 'Weeks must be between 1 and 52.143').max(52.15, 'Weeks cannot exceed 52.143').default(52),
  unpaidHolidayWeeks: z.coerce.number().min(0, 'Unpaid weeks cannot be negative').max(51, 'Unpaid weeks cannot exceed 51').default(0),
  employmentStatus: z.enum(['employed', 'self-employed']).default('employed'),
  region: regionSchema.default('rUK'),
  taxCode: z.string().trim().max(12).default('1257L'),
  pensionMethod: pensionMethodSchema.default('none'),
  employeePensionPercent: z.coerce.number().min(0).max(100).default(5),
  undergradPlan: undergradPlanSchema.default('none'),
  hasPostgradLoan: z.boolean().default(false),
  ageBand: z.enum(['21plus', '18to20', 'under18', 'apprentice']).default('21plus'),
});

export const ratePerHourToSalarySchema = salaryToHourlySchema.omit({ annualSalary: true }).extend({
  hourlyRate: z.coerce.number().min(0, 'Hourly rate cannot be negative').max(10_000, 'Hourly rate must be £10,000 or less'),
});

export const partTimeSalarySchema = z.object({
  fullTimeSalary: nonNegativeMoney,
  fullTimeHours: z.coerce.number().min(1).max(80),
  partTimeHours: z.coerce.number().min(0.5).max(80),
  region: regionSchema.default('rUK'),
});

export const overtimeEntrySchema = z.object({
  label: z.string().trim().max(40).default('Overtime'),
  hours: z.coerce
    .number({ message: 'Enter valid overtime hours' })
    .min(0, 'Hours cannot be negative')
    .max(500, 'Overtime hours must be 500 or less'),
  multiplier: z.coerce
    .number({ message: 'Enter a valid multiplier' })
    .min(0.1, 'Multiplier must be greater than 0')
    .max(5, 'Multiplier must be 5x or less'),
});

export const overtimePaySchema = z.object({
  basePayMode: z.enum(['hourly', 'salary']).default('hourly'),
  baseHourlyRate: z.coerce
    .number({ message: 'Enter a valid hourly rate' })
    .min(0, 'Hourly rate cannot be negative')
    .max(5_000, 'Hourly rate must be £5,000 or less'),
  overtimeHours: z.coerce
    .number({ message: 'Enter valid overtime hours' })
    .min(0, 'Overtime hours cannot be negative')
    .max(500, 'Overtime hours must be 500 or less'),
  multiplier: z.coerce
    .number({ message: 'Enter a valid multiplier' })
    .min(0.1, 'Multiplier must be greater than 0')
    .max(5, 'Multiplier must be 5x or less')
    .default(1.5),
  normalHoursPerWeek: z.coerce
    .number({ message: 'Enter valid contracted hours' })
    .min(0, 'Hours cannot be negative')
    .max(168, 'Weekly hours cannot exceed 168')
    .default(37.5),
  daysPerWeek: z.coerce
    .number({ message: 'Enter valid working days' })
    .min(1, 'Working days must be between 1 and 7')
    .max(7, 'Working days must be between 1 and 7')
    .default(5),
  period: z.enum(['one-off', 'weekly', 'monthly']).default('one-off'),
  regularAnnualSalary: nonNegativeMoney.default(0),
  includeTaxImpact: z.boolean().default(false),
  region: regionSchema.default('rUK'),
  taxCode: z.string().trim().max(12).default('1257L'),
  pensionMethod: pensionMethodSchema.default('none'),
  employeePensionPercent: z.coerce.number().min(0).max(100).default(5),
  undergradPlan: undergradPlanSchema.default('none'),
  hasPostgradLoan: z.boolean().default(false),
  ageBand: z.enum(['21plus', '18to20', 'under18', 'apprentice']).default('21plus'),
});

export const selfEmployedSchema = z.object({
  annualTurnover: nonNegativeMoney,
  allowableExpenses: nonNegativeMoney.default(0),
  useTradingAllowance: z.boolean().default(false),
  payeSalary: nonNegativeMoney.default(0),
  otherTaxableIncome: nonNegativeMoney.default(0),
  dividendIncome: nonNegativeMoney.default(0),
  savingsInterest: nonNegativeMoney.default(0),
  pensionGrossContribution: nonNegativeMoney.default(0),
  region: regionSchema.default('rUK'),
  includeVoluntaryClass2: z.boolean().default(false),
  undergradPlan: undergradPlanSchema.default('none'),
  hasPostgradLoan: z.boolean().default(false),
});

export const vatSchema = z.object({
  amount: nonNegativeMoney,
  operation: z.enum(['add', 'remove']).default('add'),
  vatRatePercent: z.coerce.number().min(0).max(100).default(20),
});

export const annualLeaveSchema = z.object({
  basis: z.enum(['days', 'hours', 'irregular-hours']).default('days'),
  daysPerWeek: z.coerce.number().min(0.5).max(7).default(5),
  hoursPerWeek: z.coerce.number().min(1).max(80).default(37.5),
  irregularHoursWorked: z.coerce.number().min(0).max(4000).default(0),
  employmentMode: z.enum(['full-year', 'joiner', 'leaver']).default('full-year'),
  leaveYearFraction: z.coerce.number().min(0).max(1).default(1),
  bankHolidaysCount: z.coerce.number().min(0).max(15).default(8),
});

export const sspSchema = z.object({
  averageWeeklyEarnings: nonNegativeMoney,
  qualifyingDaysPerWeek: z.coerce.number().int().min(1).max(7).default(5),
  sickDaysInPeriod: z.coerce.number().int().min(1).max(196).default(5),
});

export const smpSchema = z.object({
  averageWeeklyEarnings: nonNegativeMoney,
  weeksOfMaternityLeave: z.coerce.number().int().min(1).max(39).default(39),
  continuousService26Weeks: z.boolean().default(true),
});

export const redundancySchema = z.object({
  ageAtDismissal: z.coerce.number().int().min(16).max(90),
  completeYearsOfService: z.coerce.number().int().min(0).max(60),
  grossWeeklyPay: nonNegativeMoney,
});
