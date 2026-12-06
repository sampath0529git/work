/**
 * Verified 2026/27 UK tax year (6 April 2026 to 5 April 2027) constants for the
 * Self-Employed Tax Calculator.
 *
 * Official sources:
 * - Income Tax (England, Wales & NI): https://www.gov.uk/income-tax-rates
 * - Income Tax (Scotland): https://www.gov.uk/scottish-income-tax and
 *   https://www.gov.scot/publications/scottish-income-tax-rates-and-bands/pages/rates-and-bands-2026-to-2027/
 * - Class 4 & Class 2 National Insurance: https://www.gov.uk/self-employed-national-insurance-rates
 * - Class 1 Employee NI (reference for employed + self-employed): https://www.gov.uk/national-insurance/how-much-you-pay
 * - Trading Allowance (£1,000): https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income
 * - Student Loan repayment thresholds: https://www.gov.uk/repaying-your-student-loan/when-you-start-repaying
 *   and https://www.gov.uk/government/news/student-loans-interest-rates-and-repayment-threshold-announcement--6
 * - Self Assessment deadlines & Payments on Account: https://www.gov.uk/pay-self-assessment-tax-bill/deadlines
 *   and https://www.gov.uk/understand-self-assessment-bill/payments-on-account
 * - Making Tax Digital for Income Tax: https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/using-making-tax-digital-for-income-tax-for-the-first-time
 * - Pension tax relief & Annual Allowance: https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief
 */

export const SELF_EMPLOYED_TAX_YEAR_2026_27 = {
  taxYearLabel: '2026/27',
  startsOn: '6 April 2026',
  endsOn: '5 April 2027',
  lastReviewedLabel: '4 December 2026',

  /** https://www.gov.uk/income-tax-rates */
  personalAllowance: {
    standardPence: 12_570_00,
    standardPounds: 12_570,
    taperStartPence: 100_000_00,
    taperStartPounds: 100_000,
    taperZeroPounds: 125_140,
    taperRatio: '£1 reduction for every £2 of adjusted net income over £100,000',
    standardPayeCode: '1257L',
  },

  /** https://www.gov.uk/income-tax-rates */
  incomeTaxRukBands: [
    { name: 'Basic rate', rate: 0.2, widthPounds: 37_700, totalRangeLabel: '£12,571 to £50,270' },
    { name: 'Higher rate', rate: 0.4, widthPounds: 87_440, totalRangeLabel: '£50,271 to £125,140' },
    { name: 'Additional rate', rate: 0.45, widthPounds: null, totalRangeLabel: 'Over £125,140' },
  ] as const,

  /** https://www.gov.uk/scottish-income-tax */
  incomeTaxScotlandBands: [
    { name: 'Starter rate', rate: 0.19, widthPounds: 3_967, totalRangeLabel: '£12,571 to £16,537' },
    { name: 'Basic rate', rate: 0.2, widthPounds: 12_989, totalRangeLabel: '£16,538 to £29,526' },
    { name: 'Intermediate rate', rate: 0.21, widthPounds: 14_136, totalRangeLabel: '£29,527 to £43,662' },
    { name: 'Higher rate', rate: 0.42, widthPounds: 31_338, totalRangeLabel: '£43,663 to £75,000' },
    { name: 'Advanced rate', rate: 0.45, widthPounds: 62_710, totalRangeLabel: '£75,001 to £125,140' },
    { name: 'Top rate', rate: 0.48, widthPounds: null, totalRangeLabel: 'Over £125,140' },
  ] as const,

  /** https://www.gov.uk/self-employed-national-insurance-rates */
  nationalInsurance: {
    class4LowerProfitsLimitPence: 12_570_00,
    class4LowerProfitsLimitPounds: 12_570,
    class4UpperProfitsLimitPence: 50_270_00,
    class4UpperProfitsLimitPounds: 50_270,
    class4MainRate: 0.06,
    class4UpperRate: 0.02,
    class2SmallProfitsThresholdPence: 7_105_00,
    class2SmallProfitsThresholdPounds: 7_105,
    class2WeeklyVoluntaryPence: 365,
    class2WeeklyVoluntaryPounds: 3.65,
    class1EmployeeMainRate: 0.08,
    class1EmployeeUpperRate: 0.02,
  },

  /** https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income */
  tradingAllowance: {
    amountPence: 1_000_00,
    amountPounds: 1_000,
  },

  /** https://www.gov.uk/repaying-your-student-loan/when-you-start-repaying */
  studentLoans: [
    { id: 'plan1', label: 'Plan 1', thresholdPounds: 26_900, rate: 0.09 },
    { id: 'plan2', label: 'Plan 2', thresholdPounds: 29_385, rate: 0.09 },
    { id: 'plan4', label: 'Plan 4 (Scotland)', thresholdPounds: 33_795, rate: 0.09 },
    { id: 'plan5', label: 'Plan 5', thresholdPounds: 25_000, rate: 0.09 },
    { id: 'postgrad', label: 'Postgraduate Loan', thresholdPounds: 21_000, rate: 0.06 },
  ] as const,

  /** https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief */
  pensions: {
    annualAllowancePence: 60_000_00,
    annualAllowancePounds: 60_000,
    reliefAtSourceNetMultiplier: 0.8,
  },

  /** https://www.gov.uk/understand-self-assessment-bill/payments-on-account */
  selfAssessment: {
    paymentsOnAccountMinBillPence: 1_000_00,
    paymentsOnAccountMinBillPounds: 1_000,
    maxAtSourceShareExempt: 0.8,
    instalmentFraction: 0.5,
    registerByDateFor2026_27: '5 October 2027',
    balancingPaymentDueFor2026_27: '31 January 2028',
    ongoingCyclePoa1Date: '31 January 2027',
    ongoingCyclePoa2Date: '31 July 2027',
    nextCyclePoa1Date: '31 January 2028',
    nextCyclePoa2Date: '31 July 2028',
  },

  /** https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/using-making-tax-digital-for-income-tax-for-the-first-time */
  makingTaxDigital: [
    { startDate: '6 April 2026', qualifyingGrossIncome: 'Over £50,000 (in 2024/25)' },
    { startDate: '6 April 2027', qualifyingGrossIncome: 'Over £30,000 (in 2025/26)' },
    { startDate: '6 April 2028', qualifyingGrossIncome: 'Over £20,000 (in 2026/27)' },
  ] as const,

  /** https://www.gov.uk/register-for-vat */
  vat: {
    registrationThresholdPence: 90_000_00,
    registrationThresholdPounds: 90_000,
    deregistrationThresholdPounds: 88_000,
  },

  officialSources: [
    { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
    { label: 'GOV.UK: Scottish Income Tax rates and bands', url: 'https://www.gov.uk/scottish-income-tax' },
    {
      label: 'gov.scot: Scottish Income Tax rates and bands 2026 to 2027',
      url: 'https://www.gov.scot/publications/scottish-income-tax-rates-and-bands/pages/rates-and-bands-2026-to-2027/',
    },
    {
      label: 'GOV.UK: Self-employed National Insurance rates (Class 4 & Class 2)',
      url: 'https://www.gov.uk/self-employed-national-insurance-rates',
    },
    {
      label: 'GOV.UK: How much National Insurance you pay (employed & self-employed)',
      url: 'https://www.gov.uk/national-insurance/how-much-you-pay',
    },
    {
      label: 'GOV.UK: Deferring National Insurance if you have more than one job',
      url: 'https://www.gov.uk/defer-national-insurance',
    },
    {
      label: 'GOV.UK: Expenses if you’re self-employed',
      url: 'https://www.gov.uk/expenses-if-youre-self-employed',
    },
    {
      label: 'GOV.UK: Tax-free £1,000 trading allowance',
      url: 'https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income',
    },
    {
      label: 'GOV.UK: Repaying your student loan — thresholds and rates',
      url: 'https://www.gov.uk/repaying-your-student-loan/when-you-start-repaying',
    },
    {
      label: 'GOV.UK: Register for Self Assessment',
      url: 'https://www.gov.uk/register-for-self-assessment',
    },
    {
      label: 'GOV.UK: Self Assessment tax return deadlines',
      url: 'https://www.gov.uk/pay-self-assessment-tax-bill/deadlines',
    },
    {
      label: 'GOV.UK: Understand your Self Assessment bill & Payments on Account',
      url: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account',
    },
    {
      label: 'GOV.UK: Using Making Tax Digital for Income Tax',
      url: 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/using-making-tax-digital-for-income-tax-for-the-first-time',
    },
    {
      label: 'GOV.UK: How to register for VAT (£90,000 threshold)',
      url: 'https://www.gov.uk/register-for-vat',
    },
    {
      label: 'GOV.UK: Tax relief on private pension contributions',
      url: 'https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief',
    },
  ] as const,
} as const;
