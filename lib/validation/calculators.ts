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
export const employerNiCategorySchema = z.enum(['A', 'B', 'C', 'H', 'J', 'M', 'V', 'Z']);
export const niCategorySchema = employerNiCategorySchema;
export const niPeriodSchema = z.enum(['annual', 'monthly', 'fortnightly', 'weekly']);
export const niCalculationModeSchema = z.enum([
  'employee',
  'employer',
  'self-employed',
  'voluntary',
]);

const niMoneyField = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '') return NaN;
      return Number(trimmed);
    }
    return val;
  },
  z
    .number({ message: 'Enter a valid amount between £0 and £999,999' })
    .refine((n) => Number.isFinite(n), 'Enter a valid amount between £0 and £999,999')
    .min(0, 'Amount cannot be negative')
    .max(999_999, 'Amount must be £999,999 or less'),
);

const niOptionalMoneyField = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '') return 0;
      return Number(trimmed);
    }
    if (val === undefined || val === null) return 0;
    return val;
  },
  z
    .number({ message: 'Enter a valid amount between £0 and £999,999' })
    .refine((n) => Number.isFinite(n), 'Enter a valid amount between £0 and £999,999')
    .min(0, 'Amount cannot be negative')
    .max(999_999, 'Amount must be £999,999 or less'),
);

export const nationalInsuranceSchema = z
  .object({
    mode: niCalculationModeSchema.default('employee'),
    period: niPeriodSchema.default('annual'),
    grossAmount: niMoneyField,
    category: niCategorySchema.default('A'),
    salarySacrifice: niOptionalMoneyField.default(0),
    applyEmploymentAllowance: z.boolean().default(false),
    selfEmployedInputBasis: z.enum(['profit', 'turnover']).default('profit'),
    allowableExpenses: niOptionalMoneyField.default(0),
    useTradingAllowance: z.boolean().default(true),
    includeVoluntaryClass2: z.boolean().default(false),
    voluntaryClass3Weeks: z.preprocess(
      (val) => {
        if (typeof val === 'string') {
          const trimmed = val.trim();
          if (trimmed === '') return NaN;
          return Number(trimmed);
        }
        return val;
      },
      z
        .number({ message: 'Enter a whole number of weeks from 0 to 52' })
        .int('Weeks must be a whole number')
        .min(0, 'Weeks must be between 0 and 52')
        .max(52, 'Maximum 52 qualifying weeks in one tax year'),
    ),
  })
  .superRefine((data, ctx) => {
    if (
      (data.mode === 'employee' || data.mode === 'employer') &&
      data.salarySacrifice > data.grossAmount
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['salarySacrifice'],
        message: 'Salary sacrifice cannot exceed gross pay',
      });
    }
  });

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

const vatMoneyField = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '') return NaN;
      return Number(trimmed);
    }
    return val;
  },
  z
    .number({ message: 'Enter a valid amount between £0 and £999,999,999.99' })
    .refine((n) => Number.isFinite(n), 'Enter a valid amount between £0 and £999,999,999.99')
    .min(0, 'Amount cannot be negative')
    .max(999_999_999.99, 'Amount must be £999,999,999.99 or less'),
);

const vatRateField = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '') return NaN;
      return Number(trimmed);
    }
    return val;
  },
  z
    .number({ message: 'Enter a VAT rate between 0% and 100%' })
    .refine((n) => Number.isFinite(n), 'Enter a VAT rate between 0% and 100%')
    .min(0, 'VAT rate cannot be negative')
    .max(100, 'VAT rate cannot exceed 100%'),
);

export const vatSchema = z.object({
  amount: vatMoneyField,
  operation: z.enum(['add', 'remove']).default('add'),
  vatRatePercent: vatRateField.default(20),
});

export const vatFlatRateSchema = z.object({
  turnover: vatMoneyField,
  turnoverIsInclusive: z.boolean().default(true),
  customerVatRatePercent: vatRateField.default(20),
  flatRatePercent: vatRateField.default(14.5),
  applyFirstYearDiscount: z.boolean().default(false),
});

export const vatMarginSchema = z.object({
  sellingPrice: vatMoneyField,
  purchasePrice: vatMoneyField,
  vatRatePercent: vatRateField.default(20),
});

export const vatBulkLineSchema = z.object({
  label: z.string().trim().max(80).default('Line item'),
  amount: vatMoneyField,
  operation: z.enum(['add', 'remove']).default('add'),
  vatRatePercent: vatRateField.default(20),
});

function strictLeaveNumField(
  min: number,
  max: number,
  message: string,
) {
  return z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message })
      .refine((n) => Number.isFinite(n), message)
      .min(min, message)
      .max(max, message),
  );
}

export const annualLeaveSchema = z
  .object({
    basis: z.enum(['days', 'hours', 'irregular-hours']).default('days'),
    daysPerWeek: strictLeaveNumField(0, 7, 'Enter working days between 0 and 7 per week').default(5),
    hoursPerWeek: strictLeaveNumField(0, 80, 'Enter weekly hours between 0 and 80').default(37.5),
    fullTimeHoursPerWeek: strictLeaveNumField(
      1,
      60,
      'Enter full-time weekly hours between 1 and 60',
    ).default(37.5),
    irregularHoursWorked: strictLeaveNumField(
      0,
      4000,
      'Enter hours worked between 0 and 4,000',
    ).default(0),
    entitlementScheme: z
      .enum(['statutory', 'nhs-under-5', 'nhs-5-to-10', 'nhs-10-plus', 'custom'])
      .default('statutory'),
    customFullTimeDays: strictLeaveNumField(
      0,
      60,
      'Enter full-time annual leave days between 0 and 60',
    ).default(28),
    yearsOfService: strictLeaveNumField(
      0,
      60,
      'Years of service must be between 0 and 60',
    ).default(0),
    employmentMode: z.enum(['full-year', 'joiner', 'leaver']).default('full-year'),
    leaveYearFraction: strictLeaveNumField(0, 1, 'Leave year fraction must be 0 to 1').default(1),
    leaveYearStartIso: z.string().optional(),
    leaveYearEndIso: z.string().optional(),
    workerStartOrLeaveIso: z.string().optional(),
    ukNation: z
      .enum(['england-wales', 'scotland', 'northern-ireland', 'custom'])
      .default('england-wales'),
    bankHolidaysCount: strictLeaveNumField(
      0,
      20,
      'Bank holidays must be between 0 and 20',
    ).default(8),
    bankHolidayTreatment: z.enum(['included', 'additional']).default('included'),
    leaveAlreadyTaken: strictLeaveNumField(
      0,
      365,
      'Leave already taken cannot be negative',
    ).default(0),
    carriedOverLeave: strictLeaveNumField(
      0,
      60,
      'Carried-over leave must be between 0 and 60',
    ).default(0),
    payRateUnit: z.enum(['none', 'hourly', 'daily', 'annual']).default('none'),
    payRate: strictLeaveNumField(
      0,
      1_000_000,
      'Pay rate must be £0 or more (up to £1,000,000)',
    ).default(0),
  })
  .superRefine((data, ctx) => {
    if (
      data.basis === 'hours' &&
      data.entitlementScheme !== 'statutory' &&
      data.hoursPerWeek > data.fullTimeHoursPerWeek
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hoursPerWeek'],
        message: 'Contracted hours cannot exceed full-time hours for contractual pro-rata leave',
      });
    }

    if (
      data.employmentMode !== 'full-year' &&
      data.leaveYearStartIso &&
      data.leaveYearEndIso &&
      data.workerStartOrLeaveIso
    ) {
      const start = new Date(`${data.leaveYearStartIso}T00:00:00Z`).getTime();
      const end = new Date(`${data.leaveYearEndIso}T00:00:00Z`).getTime();
      const worker = new Date(`${data.workerStartOrLeaveIso}T00:00:00Z`).getTime();

      if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['leaveYearEndIso'],
          message: 'Leave year end date must be after leave year start date',
        });
      } else if (Number.isNaN(worker) || worker < start || worker > end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['workerStartOrLeaveIso'],
          message: 'Start or leaving date must fall within the selected leave year window',
        });
      }
    }
  });

function strictSspNumField(min: number, max: number, integerOnly: boolean, message: string) {
  return z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message })
      .refine((n) => Number.isFinite(n) && (!integerOnly || Number.isInteger(n)), message)
      .min(min, message)
      .max(max, message),
  );
}

export const sspSchema = z.object({
  averageWeeklyEarnings: strictSspNumField(
    0,
    5_000_000,
    false,
    'Enter valid earnings of £0 or more (up to £5,000,000)',
  ),
  earningsInputMode: z.enum(['awe', 'eight-week-total', 'annual-salary']).default('awe'),
  qualifyingDaysPerWeek: strictSspNumField(
    1,
    7,
    true,
    'Qualifying working days per week must be a whole number between 1 and 7',
  ).default(5),
  sickDaysInPeriod: strictSspNumField(
    0,
    365,
    true,
    'Sick days in absence period must be a whole number between 0 and 365',
  ).default(5),
  employmentStatus: z
    .enum(['employee', 'worker', 'zero-hours', 'agency', 'self-employed'])
    .default('employee'),
  isLinkedPeriod: z.boolean().default(false),
  priorLinkedSspWeeksUsed: strictSspNumField(
    0,
    28,
    false,
    'Prior linked SSP weeks must be between 0 and 28 weeks',
  ).default(0),
  contractualDailySickPay: strictSspNumField(
    0,
    10_000,
    false,
    'Contractual daily sick pay must be between £0 and £10,000',
  ).default(0),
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

function strictNumericPreprocess(val: unknown): unknown {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return NaN;
    return Number(trimmed);
  }
  return val;
}

const pensionMoneyField = z.preprocess(
  strictNumericPreprocess,
  z
    .number({ message: 'Enter a valid amount between £0 and £10,000,000' })
    .refine((n) => Number.isFinite(n), 'Enter a valid amount between £0 and £10,000,000')
    .min(0, 'Amount cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
);

export const pensionDrawdownSchema = z.object({
  startingPot: pensionMoneyField,
  takeTaxFreeLumpSum25Percent: z.boolean().default(true),
  withdrawalMode: z.enum(['inflation-adjusted', 'fixed', 'percentage']).default('inflation-adjusted'),
  annualWithdrawalGross: pensionMoneyField,
  withdrawalPercentOfPot: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter a percentage between 0% and 100%' })
      .refine((n) => Number.isFinite(n), 'Enter a percentage between 0% and 100%')
      .min(0, 'Percentage cannot be negative')
      .max(100, 'Percentage cannot exceed 100%'),
  ).default(4),
  annualGrowthPercent: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter a growth rate between -100% and 50%' })
      .refine((n) => Number.isFinite(n), 'Enter a growth rate between -100% and 50%')
      .min(-100, 'Growth rate cannot be below -100%')
      .max(50, 'Growth rate cannot exceed 50%'),
  ),
  annualFeePercent: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter a fee percentage between 0% and 10%' })
      .refine((n) => Number.isFinite(n), 'Enter a fee percentage between 0% and 10%')
      .min(0, 'Fee cannot be negative')
      .max(10, 'Annual fee cannot exceed 10%'),
  ),
  annualInflationPercent: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter an inflation rate between 0% and 100%' })
      .refine((n) => Number.isFinite(n), 'Enter an inflation rate between 0% and 100%')
      .min(0, 'Inflation rate cannot be negative')
      .max(100, 'Inflation rate cannot exceed 100%'),
  ),
  otherAnnualTaxableIncome: pensionMoneyField.default(0),
  startAge: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter a starting age between 55 and 95' })
      .refine((n) => Number.isFinite(n) && Number.isInteger(n), 'Age must be a whole number')
      .min(55, 'Minimum UK pension drawdown age is 55 (rising to 57 from April 2028)')
      .max(95, 'Starting age must be 95 or under'),
  ).default(65),
  projectionYears: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter a projection horizon between 1 and 50 years' })
      .refine((n) => Number.isFinite(n) && Number.isInteger(n), 'Years must be a whole number')
      .min(1, 'Projection horizon must be at least 1 year')
      .max(50, 'Projection horizon cannot exceed 50 years'),
  ),
  region: regionSchema.default('rUK'),
});

export const cappedDrawdownSchema = z.object({
  totalFund: pensionMoneyField,
  takeTaxFreeLumpSum25Percent: z.boolean().default(true),
  gadRatePerThousandPounds: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter a valid GOV.UK GAD rate per £1,000' })
      .refine((n) => Number.isFinite(n), 'Enter a valid GOV.UK GAD rate per £1,000')
      .min(0, 'GAD rate cannot be negative')
      .max(1000, 'GAD rate per £1,000 must be 1000 or less'),
  ),
  drawdownPercentage: z.preprocess(
    strictNumericPreprocess,
    z
      .number({ message: 'Enter a drawdown percentage between 0% and 150%' })
      .refine((n) => Number.isFinite(n), 'Enter a drawdown percentage between 0% and 150%')
      .min(0, 'Percentage cannot be negative')
      .max(150, 'Statutory capped drawdown maximum is 150% of basis amount'),
  ).default(150),
  otherAnnualTaxableIncome: pensionMoneyField.default(0),
  region: regionSchema.default('rUK'),
});
