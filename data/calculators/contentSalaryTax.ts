import type { CalculatorContentSpec } from '@/components/calculators/CalculatorPageLayout';
import {
  calculateHourlyWage,
  calculateOvertimePay,
  calculatePartTimeSalary,
  calculateSalaryToHourly,
} from '@/lib/calculations/hourly';
import {
  calculateClass1EmployeeNi,
  calculateClass1EmployerNi,
} from '@/lib/calculations/nationalInsurance';
import { calculateEmployeePayroll } from '@/lib/calculations/payrollEngine';
import { calculateSelfEmployedTax } from '@/lib/calculations/selfEmployedEngine';
import { calculateStudentLoanRepayments } from '@/lib/calculations/studentLoan';
import { calculateVat } from '@/lib/calculations/vat';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';

export function buildSalaryAndTaxContent(): Record<string, CalculatorContentSpec> {
  const config = getTaxYearConfig('2026-27');

  // Engine-generated worked examples
  const takeHomeEx = calculateEmployeePayroll({
    annualGrossSalaryPence: 45_000_00,
    region: 'rUK',
    pensionMethod: 'net-pay',
    employeePensionPercent: 5,
    undergradPlan: 'plan2',
  });

  const teacherEx = calculateEmployeePayroll({
    annualGrossSalaryPence: 42_000_00,
    region: 'rUK',
    pensionMethod: 'net-pay',
    employeePensionPercent: 8.9, // Verified 2026/27 TPS tier (£36,199–£48,727.99)
  });

  const hourlyEx = calculateHourlyWage({
    hourlyRatePence: 16_00,
    hoursPerDay: 7.5,
    daysPerWeek: 5,
    weeksPerYear: 52,
  });

  const s2hEx = calculateSalaryToHourly({
    annualSalaryPence: 39_000_00,
    hoursPerWeek: 37.5,
    paidWeeksPerYear: 52,
    unpaidHolidayWeeks: 0,
  });

  const partTimeEx = calculatePartTimeSalary({
    fullTimeAnnualSalaryPence: 48_000_00,
    fullTimeHoursPerWeek: 37.5,
    partTimeHoursPerWeek: 22.5,
    region: 'rUK',
  });

  const overtimeEx = calculateOvertimePay({
    baseHourlyRatePence: 18_00,
    overtimeHours: 10,
    multiplier: 1.5,
    regularAnnualSalaryPence: 35_000_00,
    includeEstimatedTaxImpact: true,
    region: 'rUK',
  });

  const slEx = calculateStudentLoanRepayments(36_000_00, 'plan2', true, config);

  const seEx = calculateSelfEmployedTax({
    annualTurnoverPence: 55_000_00,
    allowableExpensesPence: 8_000_00,
    region: 'rUK',
  });

  const stEx = calculateSelfEmployedTax({
    annualTurnoverPence: 70_000_00,
    allowableExpensesPence: 15_000_00,
    region: 'rUK',
  });

  const saEx = calculateSelfEmployedTax({
    annualTurnoverPence: 30_000_00,
    allowableExpensesPence: 5_000_00,
    payeSalaryPence: 35_000_00,
    region: 'rUK',
  });

  const vatEx = calculateVat({
    amountPence: 1_200_00,
    operation: 'remove',
    vatRatePercent: 20,
  });

  const niEx = calculateClass1EmployeeNi(42_000_00, 'annual', config);
  const erNiEx = calculateClass1EmployerNi(40_000_00, 'annual', 'A', false, config);
  const empCostEx = calculateEmployeePayroll({
    annualGrossSalaryPence: 40_000_00,
    region: 'rUK',
    pensionBasis: 'qualifying-earnings',
    employerPensionPercent: 3,
  });

  return {
    'take-home-pay': {
      id: 'take-home-pay',
      intro:
        'Use our 2026/27 UK take home pay calculator to estimate your pay after tax, employee National Insurance, pension deductions, and student loans across England, Wales, Northern Ireland, and Scotland.',
      assumptions: [
        'Uses 2026/27 UK tax year thresholds (6 April 2026 – 5 April 2027).',
        'Assumes Category A employee National Insurance unless your circumstances differ.',
        'Applies the £1-for-£2 Personal Allowance taper above £100,000 for standard 1257L / S1257L codes.',
        'Monthly, four-weekly, fortnightly, and weekly figures divide annual totals by 12, 13, 26, and 52.',
      ],
      methodology:
        'Contractual salary sacrifice (if selected) reduces gross pay first. Net Pay pension contributions reduce taxable income before applying Personal Allowance and regional Income Tax bands (rUK or Scottish). Relief at Source contributions extend the basic-rate band. Class 1 Employee NI (8% between £12,570 and £50,270; 2% above) and student loan deductions are calculated separately.',
      roundingPolicy:
        'Monetary calculations run in integer pence via Decimal.js using half-up rounding to the nearest penny (£0.01); student loan annual repayments floor to whole pounds.',
      extraSections: [
        {
          heading: 'Take-Home Pay Calculator for Teachers (Teachers’ Pension Scheme 2026/27)',
          paragraphs: [
            `Teachers in England and Wales contribute to the Teachers’ Pension Scheme (TPS) under tiered actual-salary contribution bands (from 7.4% up to 12.0% from 1 April 2026) deducted via the Net Pay method—meaning pension contributions come off gross pay before Income Tax is calculated, while National Insurance still applies to full contractual gross pay.`,
            `For example, on a £42,000.00 teacher salary in England (TPS tier 8.9% = ${formatPenceAsGbp(teacherEx.employeePensionNetOutOfPocketPence)}/year), our engine calculates Income Tax of ${formatPenceAsGbp(teacherEx.incomeTaxAnnualPence)}, Employee NI of ${formatPenceAsGbp(teacherEx.employeeNiAnnualPence)}, and monthly take-home pay of ${formatPenceAsGbp(teacherEx.monthly.netTakeHomePence)}. Select "Net Pay" above and enter your TPS tier percentage to model your exact salary.`,
          ],
        },
      ],
      faqs: [
        {
          question: 'How to calculate take home pay in the UK?',
          answer:
            'Start with annual gross pay, subtract any salary sacrifice or Net Pay pension contributions, deduct your Personal Allowance (£12,570 on 1257L), apply rUK or Scottish Income Tax bands, then subtract Class 1 National Insurance and any student loan repayments.',
        },
        {
          question: 'How do I calculate pay after taxes on a monthly basis?',
          answer:
            'Divide annual net take-home pay by 12 for standard monthly pay, or check your PAYE tax code and monthly NI thresholds (£1,048 Primary Threshold and £4,189 Upper Earnings Limit in 2026/27). Our results table displays annual, monthly, and weekly figures together.',
        },
        {
          question: 'Does Scotland have a different take home pay calculation?',
          answer:
            'Yes. Scottish taxpayers (tax codes starting with S) pay Scottish Income Tax across six bands from 19% to 48%, whereas England, Wales, and Northern Ireland use 20%, 40%, and 45%. National Insurance rates remain identical UK-wide.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
        { label: 'GOV.UK: Scottish Income Tax rates', url: 'https://www.gov.uk/scottish-income-tax' },
        { label: 'GOV.UK: National Insurance rates and letters', url: 'https://www.gov.uk/national-insurance-rates-letters' },
        { label: 'Teachers’ Pensions: 2026/27 Member Contributions', url: 'https://www.teacherspensions.co.uk/members/calculators/calculating-contributions.aspx' },
      ],
      workedExample: {
        title: 'Worked Example: £45,000 rUK Salary with 5% Net Pay Pension & Plan 2 Loan',
        scenario: 'England/Wales/NI employee, tax code 1257L, 5% Net Pay pension, Plan 2 student loan.',
        rows: [
          { label: 'Gross annual salary', value: formatPenceAsGbp(takeHomeEx.annual.grossPence) },
          { label: 'Net Pay pension (5%)', value: `-${formatPenceAsGbp(takeHomeEx.employeePensionNetOutOfPocketPence)}` },
          { label: 'Income Tax (20% over £12,570)', value: `-${formatPenceAsGbp(takeHomeEx.incomeTaxAnnualPence)}` },
          { label: 'Class 1 Employee NI (8%)', value: `-${formatPenceAsGbp(takeHomeEx.employeeNiAnnualPence)}` },
          { label: 'Student Loan (Plan 2)', value: `-${formatPenceAsGbp(takeHomeEx.studentLoanAnnualPence)}` },
          { label: 'Net Annual Take-Home Pay', value: formatPenceAsGbp(takeHomeEx.netTakeHomeAnnualPence) },
        ],
        conclusion: `Monthly take-home pay equals ${formatPenceAsGbp(takeHomeEx.monthly.netTakeHomePence)} (${formatPenceAsGbp(takeHomeEx.weekly.netTakeHomePence)}/week).`,
      },
    },

    'hourly-wage': {
      id: 'hourly-wage',
      intro:
        'Convert an hourly pay rate and weekly working hours into daily, weekly, monthly, and annual gross earnings under UK employment norms, including a 2026/27 National Living Wage check.',
      assumptions: [
        'Displays gross earnings before Income Tax, National Insurance, and pension deductions.',
        'Monthly earnings divide total annual gross pay by 12 calendar months.',
        'Flags hourly rates below the April 2026 National Living Wage (£12.71/hour for age 21+).',
      ],
      methodology:
        'Weekly gross pay multiplies hourly rate by daily hours and working days per week. Annual gross pay multiplies weekly gross pay by paid weeks per year (52 for full-year contracts with paid leave), and monthly pay divides annual gross by 12.',
      roundingPolicy: 'Each period figure is rounded half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Converting Between Hourly Wage and Annual Salary',
          paragraphs: [
            'If you are paid hourly and want to see your yearly equivalent, enter your hourly rate and contracted weeks (52 if your contract includes paid statutory annual leave, or fewer if you are paid strictly for shifts worked without rolled-up holiday).',
            'If you already have an annual salary offer and want to work backwards to an hourly figure with explicit paid vs unpaid holiday-week settings, use our dedicated Salary to Hourly Rate Calculator.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How do you calculate hourly wage from annual salary?',
          answer:
            'Divide your annual gross salary by your total annual paid hours (weekly contracted hours multiplied by 52 weeks). For example, £31,200 divided by 1,950 hours (37.5 hours × 52 weeks) equals £16.00 per hour.',
        },
        {
          question: 'How many working weeks are used in UK hourly wage calculations?',
          answer:
            'Standard salaried UK contracts use 52 weeks (or 52.14 weeks) because statutory 5.6 weeks of annual leave are paid. Casual or zero-hours shift estimates often use actual weeks worked, such as 46.4 weeks.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: National Minimum Wage and National Living Wage rates', url: 'https://www.gov.uk/national-minimum-wage-rates' },
      ],
      workedExample: {
        title: 'Worked Example: £16.00/Hour × 37.5 Hours/Week (52 Weeks)',
        scenario: '7.5 paid hours/day, 5 days/week, 52 paid weeks/year.',
        rows: [
          { label: 'Hourly rate', value: formatPenceAsGbp(hourlyEx.hourlyRatePence) },
          { label: 'Daily gross pay', value: formatPenceAsGbp(hourlyEx.dailyGrossPence) },
          { label: 'Weekly gross pay', value: formatPenceAsGbp(hourlyEx.weeklyGrossPence) },
          { label: 'Monthly gross pay', value: formatPenceAsGbp(hourlyEx.monthlyGrossPence) },
          { label: 'Annual gross pay', value: formatPenceAsGbp(hourlyEx.annualGrossPence) },
        ],
        conclusion: `At £16.00/hr across 37.5 hours/week, annual gross pay is ${formatPenceAsGbp(hourlyEx.annualGrossPence)}.`,
      },
    },

    'salary-to-hourly-rate': {
      id: 'salary-to-hourly-rate',
      intro:
        'Use this 2026/27 salary to hourly rate calculator UK to convert your annual salary and bonus into exact gross and net hourly, daily, weekly, and monthly pay. Switch seamlessly into rate per hour to salary calculator mode, compare 52 paid weeks against 46.4 physically worked weeks, apply Income Tax, National Insurance, Student Loans, and pensions, and check compliance with April 2026 National Minimum Wage rates.',
      assumptions: [
        'Compares 52 paid weeks (salaried contracts with 5.6 weeks paid holiday), 52.143 calendar weeks (365 ÷ 7), or 46.4 physically worked weeks (excluding 5.6 weeks leave).',
        'Net hourly pay applies 2026/27 PAYE (1257L/S1257L or custom tax code) or Self-Employed Class 4 NI (6% / 2%), plus Student Loans (Plans 1, 2, 4, 5 & Postgrad) and pension relief.',
        'Checks hourly equivalent against verified 2026/27 statutory minimum wages: £12.71/hr (21+), £10.85/hr (18–20), and £8.00/hr (under 18 and apprentices).',
      ],
      methodology:
        'Effective annual hours multiply weekly hours by (contracted weeks minus excluded unpaid weeks). Total gross pay (salary plus optional bonus) is divided by effective annual hours using Decimal.js half-up rounding, while net hourly pay divides 2026/27 take-home pay from our UK Payroll or Self-Employed engine across the same hours.',
      roundingPolicy:
        'Hourly, daily, weekly, monthly, and annual figures round half-up to the nearest penny (£0.01) for clear estimates — not tax or financial advice.',
      extraSections: [
        {
          heading: 'Paid Weeks vs Physically Worked Hours and the 253 Working-Day Rule',
          paragraphs: [
            'A standard full-time UK employment contract includes 5.6 weeks (28 days) of statutory paid holiday, so dividing annual salary by 52 weeks × weekly hours matches normal payroll comparisons. Dividing by 52.143 weeks (365 ÷ 7) reflects an exact calendar year.',
            'If you are comparing a permanent salary against freelance or zero-hours hourly work where time off is unpaid, excluding 5.6 weeks gives 46.4 physically worked weeks and a higher true rate per worked hour. For day-rate comparisons across Monday–Friday schedules, this calculator also shows a 253 UK working-day daily figure alongside your custom days-per-week rate.',
          ],
        },
        {
          heading: 'Two-Way Hourly Conversion, Pensions, Student Loans and Self-Employment',
          paragraphs: [
            'Switching direction turns this tool into a rate per hour to salary calculator, multiplying your hourly pay rate by weekly hours and working weeks before calculating 2026/27 Income Tax, National Insurance, and take-home pay in England, Wales, Northern Ireland, or Scotland.',
            'Adding pension contributions shows the annual tax and NI saved under Salary Sacrifice versus Net Pay or Relief at Source schemes, while Student Loan Plans 1, 2, 4, 5, and Postgraduate Loans deduct at verified 2026/27 thresholds. Self-employed users can toggle out of PAYE to apply Class 4 NI (6% between £12,570 and £50,270, 2% above) instead of Class 1 employee NI.',
          ],
        },
        {
          heading: '2026/27 UK National Minimum Wage and National Living Wage Compliance',
          paragraphs: [
            'From April 2026, the statutory UK hourly floors are £12.71/hr for workers aged 21 and over (National Living Wage), £10.85/hr for ages 18–20, and £8.00/hr for under-18s and eligible apprentices. Select your age band to verify whether regular unpaid overtime or long contracted hours push your effective hourly pay below the legal minimum.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How to calculate hourly rate from an annual salary?',
          answer:
            'Multiply your contracted weekly hours by 52 to get annual paid hours, then divide your gross annual salary (plus any regular taxable bonus) by that total. For example, on £39,000 working 37.5 hours per week across 52 weeks (1,950 hours), your gross hourly rate is £20.00/hr.',
        },
        {
          question: 'How to calculate hourly rate from salary?',
          answer:
            'Take your annual salary and divide it by your annual working hours (weekly hours × paid weeks). Using 52 weeks gives your standard salaried rate (£20.00/hr on £39,000 for 37.5 hrs/wk), while excluding 5.6 holiday weeks (46.4 worked weeks) shows your rate per physically worked hour (£22.41/hr).',
        },
        {
          question: 'How do you calculate a salary to an hourly rate?',
          answer:
            'Use the formula Hourly Rate = Annual Salary ÷ (Hours per Week × Weeks per Year). To estimate net take-home pay per hour in 2026/27, subtract Income Tax, National Insurance, Student Loan repayments, and employee pension deductions before dividing by your annual hours.',
        },
        {
          question: 'What is the difference between 52 paid weeks and 46.4 worked weeks?',
          answer:
            'Salaried staff are paid across all 52 weeks because statutory 5.6 weeks of annual leave are paid. Self-employed contractors are only paid when working, so dividing a salary by 46.4 worked weeks lets you compare a salaried job against an hourly contractor rate fairly.',
        },
        {
          question: 'What are the 2026/27 UK National Minimum Wage and Living Wage hourly rates?',
          answer:
            'For 2026/27 (from April 2026), statutory minimum hourly rates are £12.71 for workers aged 21 and over, £10.85 for ages 18–20, and £8.00 for under-18s and eligible apprentices. Unpaid overtime must never reduce average pay in a pay reference period below these floors.',
        },
        {
          question: 'How do pension salary sacrifice, tax codes, and student loans affect net hourly pay?',
          answer:
            'Salary sacrifice lowers gross taxable pay before Income Tax, Class 1 NI, and Student Loan deductions, boosting net efficiency per hour compared with Relief at Source. Custom tax codes (such as S1257L in Scotland, BR, or reduced allowances) adjust your annual tax-free Personal Allowance directly.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Holiday entitlement rights', url: 'https://www.gov.uk/holiday-entitlement-rights' },
        { label: 'GOV.UK: National Minimum Wage and National Living Wage rates', url: 'https://www.gov.uk/national-minimum-wage-rates' },
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
        { label: 'GOV.UK: Repaying your student loan — thresholds', url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay' },
      ],
      workedExample: {
        title: 'Worked Example: £39,000 Annual Salary on 37.5 Hours/Week (2026/27)',
        scenario: '52 paid weeks, 0 unpaid weeks, 37.5 paid hours/week, Employed (1257L, rUK).',
        rows: [
          { label: 'Annual gross salary', value: formatPenceAsGbp(s2hEx.totalAnnualGrossPence) },
          { label: 'Annual paid hours (52 × 37.5h)', value: `${s2hEx.totalAnnualPaidHours} hrs` },
          { label: 'Gross hourly rate (52 paid wks)', value: formatPenceAsGbp(s2hEx.hourlyRatePence) },
          { label: 'Gross hourly rate (46.4 worked wks)', value: formatPenceAsGbp(s2hEx.workedBasisHourlyRatePence) },
          { label: 'Income Tax & Class 1 NI', value: `-${formatPenceAsGbp(s2hEx.incomeTaxAnnualPence + s2hEx.niAnnualPence)}` },
          { label: 'Annual net take-home pay', value: formatPenceAsGbp(s2hEx.annualNetPence) },
          { label: 'Net hourly take-home rate', value: formatPenceAsGbp(s2hEx.hourlyNetPence) },
        ],
        conclusion: `£39,000 across 1,950 paid hours equates to ${formatPenceAsGbp(s2hEx.hourlyRatePence)}/hr gross and ${formatPenceAsGbp(s2hEx.hourlyNetPence)}/hr net take-home after 2026/27 Income Tax and NI.`,
      },
    },

    'part-time-salary': {
      id: 'part-time-salary',
      intro:
        'Work out your pro-rata part-time gross salary and estimated 2026/27 take-home pay from a full-time equivalent (FTE) salary and weekly hours.',
      assumptions: [
        'Pro-rata ratio equals part-time weekly hours divided by full-time weekly hours.',
        'Estimated net pay assumes standard 1257L / S1257L tax code with no pension or student loan deductions.',
      ],
      methodology:
        'Full-time annual salary is multiplied by (part-time hours ÷ full-time hours). The resulting pro-rata annual gross salary is passed through our 2026/27 UK Payroll Engine to estimate Income Tax and Class 1 NI.',
      roundingPolicy: 'Pro-rata gross and net figures are rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate part time salary in the UK?',
          answer:
            'Divide your part-time weekly hours by your employer’s full-time hours, then multiply by the full-time equivalent (FTE) annual salary. For example, 22.5 hours out of 37.5 hours is 60% FTE, so a £48,000 FTE role pays £28,800 gross.',
        },
        {
          question: 'Do part-time workers get the same hourly rate and holiday rules?',
          answer:
            'Yes. Under the Part-time Workers Regulations, employers must pay part-time staff the same pro-rata hourly rate as comparable full-time colleagues, and statutory annual leave remains 5.6 weeks pro-rata based on days or hours worked.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Part-time workers’ rights', url: 'https://www.gov.uk/part-time-worker-rights' },
      ],
      workedExample: {
        title: 'Worked Example: 22.5 Hours/Week on a £48,000 FTE Role (rUK)',
        scenario: '37.5 full-time hours, 22.5 part-time hours (60% FTE), England/Wales/NI.',
        rows: [
          { label: 'Pro-rata annual gross', value: formatPenceAsGbp(partTimeEx.proRataAnnualGrossPence) },
          { label: 'Pro-rata monthly gross', value: formatPenceAsGbp(partTimeEx.proRataMonthlyGrossPence) },
          { label: 'Estimated Income Tax', value: `-${formatPenceAsGbp(partTimeEx.estimatedIncomeTaxPence)}` },
          { label: 'Estimated Employee NI', value: `-${formatPenceAsGbp(partTimeEx.estimatedEmployeeNiPence)}` },
          { label: 'Estimated annual net pay', value: formatPenceAsGbp(partTimeEx.estimatedAnnualNetPence) },
        ],
        conclusion: `Monthly net take-home pay is estimated at ${formatPenceAsGbp(partTimeEx.estimatedMonthlyNetPence)}.`,
      },
    },

    'overtime-pay': {
      id: 'overtime-pay',
      intro:
        'Calculate your UK overtime pay rate and gross overtime earnings using 1.25x, 1.5x, or 2x multipliers, plus optional marginal Income Tax and National Insurance impact.',
      assumptions: [
        'Tax impact compares your annual payroll with and without the overtime amount on a standard 1257L code.',
        'Employers are not legally required to pay higher multipliers unless stated in your contract.',
      ],
      methodology:
        'Overtime hourly rate multiplies standard hourly rate by the selected multiplier. When tax impact is enabled, our payroll engine computes the marginal difference in Income Tax and Class 1 NI above your regular annual salary.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Overtime and UK Holiday Pay Rules',
          paragraphs: [
            'Under UK employment case law and the Working Time Regulations, regular non-guaranteed or guaranteed overtime must generally be included when calculating a worker’s normal remuneration for the first 4 weeks of statutory annual leave.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How do you calculate overtime pay?',
          answer:
            'Multiply your standard hourly rate by the overtime multiplier (such as 1.5 for time-and-a-half), then multiply by the overtime hours worked. Remember that overtime is subject to Income Tax and National Insurance at your marginal rate.',
        },
        {
          question: 'Is overtime taxed at a higher rate in the UK?',
          answer:
            'Overtime is taxed at the exact same Income Tax and National Insurance bands as your normal pay, not a special overtime tax rate. However, extra earnings can push the top slice into the 40% higher band or trigger extra student loan deductions.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Overtime rights', url: 'https://www.gov.uk/overtime-your-rights' },
      ],
      workedExample: {
        title: 'Worked Example: 10 Overtime Hours at 1.5x on £18.00/hr (£35k Base)',
        scenario: 'Base rate £18.00/hr, 10 hours at 1.5x, regular rUK salary £35,000.',
        rows: [
          { label: 'Overtime hourly rate (1.5x)', value: formatPenceAsGbp(overtimeEx.overtimeHourlyRatePence) },
          { label: 'Gross overtime pay', value: formatPenceAsGbp(overtimeEx.grossOvertimePayPence) },
          { label: 'Marginal Income Tax (20%)', value: `-${formatPenceAsGbp(overtimeEx.estimatedExtraTaxPence)}` },
          { label: 'Marginal Employee NI (8%)', value: `-${formatPenceAsGbp(overtimeEx.estimatedExtraNiPence)}` },
          { label: 'Estimated net overtime pay', value: formatPenceAsGbp(overtimeEx.estimatedNetOvertimePayPence) },
        ],
        conclusion: `You keep an estimated ${formatPenceAsGbp(overtimeEx.estimatedNetOvertimePayPence)} after marginal tax and NI.`,
      },
    },

    'student-loan-repayment': {
      id: 'student-loan-repayment',
      intro:
        'Calculate 2026/27 UK student loan repayments across Plan 1, Plan 2, Plan 4 (Scotland), Plan 5, and Postgraduate Loans, including simultaneous repayments.',
      assumptions: [
        'Uses verified 2026/27 annual thresholds: Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 (£33,795), Plan 5 (£25,000), Postgraduate (£21,000).',
        'Assumes constant annual earnings; monthly/weekly PAYE deductions can vary if you receive a one-off bonus.',
      ],
      methodology:
        'Income above each selected plan threshold is multiplied by 9% (for Plans 1, 2, 4, and 5) or 6% (for Postgraduate Loans). If you hold both an undergraduate plan and a Postgraduate Loan, both deductions run concurrently.',
      roundingPolicy: 'HMRC payroll student loan deductions round down to the nearest whole pound.',
      extraSections: [],
      faqs: [
        {
          question: 'How are student loan repayments calculated in the UK?',
          answer:
            'You repay 9% of gross income above your undergraduate plan threshold (or 6% above £21,000 for Postgraduate Loans). Repayments stop automatically once the loan is cleared or written off, and nothing is deducted in months when earnings fall below the monthly threshold.',
        },
        {
          question: 'Can salary sacrifice reduce my UK student loan deductions?',
          answer:
            'Yes. Unlike Net Pay or Relief at Source pensions, contractual salary sacrifice lowers your gross pay for student loan assessment, reducing monthly repayments by 9% (or 15% with a Postgraduate Loan) of the sacrificed amount while keeping the balance repayable over the loan term.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Repaying your student loan — thresholds', url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay' },
      ],
      workedExample: {
        title: 'Worked Example: £36,000 Salary with Plan 2 + Postgraduate Loan',
        scenario: '£36,000 gross annual salary, Plan 2 (£29,385 threshold) + Postgraduate Loan (£21,000 threshold).',
        rows: [
          { label: 'Plan 2 repayment (9% over £29,385)', value: formatPenceAsGbp(slEx.undergradAnnualPence) },
          { label: 'Postgraduate Loan (6% over £21,000)', value: formatPenceAsGbp(slEx.postgradAnnualPence) },
          { label: 'Total annual repayment', value: formatPenceAsGbp(slEx.totalAnnualPence) },
          { label: 'Monthly payroll deduction', value: formatPenceAsGbp(slEx.totalMonthlyPence) },
        ],
        conclusion: `Combined student loan deductions total ${formatPenceAsGbp(slEx.totalMonthlyPence)} per month.`,
      },
    },

    'self-employed-tax': {
      id: 'self-employed-tax',
      intro:
        'Estimate 2026/27 UK Income Tax and Class 4 / Class 2 National Insurance for self-employed workers, freelancers, and contractors—including combined PAYE employment.',
      assumptions: [
        'Self-employed profits are never subject to Class 1 employee National Insurance.',
        'Class 4 NI applies at 6% between £12,570 and £50,270, and 2% above £50,270.',
        'Compulsory Class 2 NI is abolished; profits at or above £7,105 receive automatic NI credit.',
      ],
      methodology:
        'Taxable profit equals turnover minus allowable expenses (or £1,000 Trading Allowance if selected). Taxable profit is stacked on top of any PAYE salary to apply regional Income Tax bands, while Class 4 NI applies strictly to self-employed profits.',
      roundingPolicy: 'Tax and Class 4 NI amounts round half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Freelance Tax Calculator Guide: How to Calculate Tax as a Freelancer',
          paragraphs: [
            'If you work as a UK freelancer operating as a sole trader rather than through a limited company, HMRC treats your freelance invoices (minus allowable business expenses such as software, equipment, home-office proportion, and travel) as self-employed profit.',
            'To calculate tax as a freelancer in 2026/27, set aside Income Tax at your marginal rate (20%/40%/45% in rUK, or Scottish rates) plus 6% Class 4 National Insurance on profits between £12,570 and £50,270 (2% above). If you also work a PAYE day job, enter your PAYE salary above so your freelance earnings are taxed in the correct higher band.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How to calculate self employment tax in the UK?',
          answer:
            'Subtract allowable business expenses (or the £1,000 trading allowance) from turnover to find taxable profit. Calculate Income Tax on profit above the £12,570 Personal Allowance, then add Class 4 National Insurance at 6% on profits between £12,570 and £50,270 (2% above).',
        },
        {
          question: 'How to calculate tax for freelancers who also have a PAYE job?',
          answer:
            'Your PAYE salary uses your Personal Allowance and basic tax band first, so freelance profits are taxed at your combined marginal Income Tax rate. However, Class 4 NI only applies to your freelance profit, separate from Class 1 NI already deducted from your PAYE payslip.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Self-employed National Insurance rates', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
        { label: 'GOV.UK: Expenses if you’re self-employed', url: 'https://www.gov.uk/expenses-if-youre-self-employed' },
      ],
      workedExample: {
        title: 'Worked Example: £55,000 Turnover & £8,000 Expenses (rUK)',
        scenario: 'Sole trader / freelancer in England, £55,000 turnover, £8,000 allowable expenses.',
        rows: [
          { label: 'Taxable self-employed profit', value: formatPenceAsGbp(seEx.taxableSelfEmployedProfitPence) },
          { label: 'Income Tax (20% over £12,570)', value: formatPenceAsGbp(seEx.totalIncomeTaxPence) },
          { label: 'Class 4 National Insurance (6%)', value: formatPenceAsGbp(seEx.class4NiPence) },
          { label: 'Estimated Self Assessment bill', value: formatPenceAsGbp(seEx.estimatedSelfAssessmentDuePence) },
        ],
        conclusion: `Net profit after Income Tax and Class 4 NI is ${formatPenceAsGbp(seEx.netSelfEmployedProfitAfterTaxPence)}.`,
      },
    },

    'sole-trader-tax': {
      id: 'sole-trader-tax',
      intro:
        'Calculate UK sole trader taxable profit from business turnover and allowable expenses, plus your 2026/27 Income Tax, Class 4 NI, and net take-home profit.',
      assumptions: [
        'Assumes sole trader / unincorporated business basis rather than Limited Company Corporation Tax.',
        'Includes Payments on Account indicator for bills exceeding £1,000.',
      ],
      methodology:
        'Deducts allowable expenses (or £1,000 Trading Allowance) from gross turnover to determine taxable profit, then runs our shared UK Self-Employed Tax Engine for Income Tax and Class 4/Class 2 NI.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Limited Company vs Sole Trader Tax (Explanatory Overview)',
          paragraphs: [
            'As a sole trader, you and your business are legally the same entity: you pay Income Tax and Class 4 National Insurance on all taxable business profits, whether you leave cash in the business bank account or spend it personally.',
            'By contrast, a Limited Company pays Corporation Tax on profits, and directors extract personal income via a mix of PAYE salary and dividends (which carry 2026/27 dividend tax rates of 10.75%, 35.75%, and 39.35% above the £500 allowance). Higher-profit businesses should consult a qualified accountant before incorporating.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How much tax will I pay as a sole trader?',
          answer:
            'In 2026/27, sole traders pay 0% up to £12,570 profit, then 20% Income Tax plus 6% Class 4 NI (26% combined in rUK) up to £50,270, rising to 40% Income Tax plus 2% Class 4 NI (42% combined) above £50,270.',
        },
        {
          question: 'Should a sole trader claim actual expenses or the £1,000 trading allowance?',
          answer:
            'Claim whichever is higher. If your allowable business costs are below £1,000 in the tax year, claiming the £1,000 trading allowance reduces your taxable profit further; if actual expenses exceed £1,000, deducting actual costs saves more tax.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Set up as a sole trader', url: 'https://www.gov.uk/set-up-sole-trader' },
        { label: 'GOV.UK: Self-employed National Insurance rates', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
      ],
      workedExample: {
        title: 'Worked Example: £70,000 Turnover & £15,000 Expenses (rUK)',
        scenario: 'Sole trader with £70,000 turnover and £15,000 allowable expenses (£55,000 profit).',
        rows: [
          { label: 'Taxable profit', value: formatPenceAsGbp(stEx.taxableSelfEmployedProfitPence) },
          { label: 'Income Tax (20% + 40% above £50,270)', value: formatPenceAsGbp(stEx.totalIncomeTaxPence) },
          { label: 'Class 4 NI (6% + 2% above £50,270)', value: formatPenceAsGbp(stEx.class4NiPence) },
          { label: 'Estimated annual tax bill', value: formatPenceAsGbp(stEx.estimatedSelfAssessmentDuePence) },
        ],
        conclusion: `Total estimated bill is ${formatPenceAsGbp(stEx.estimatedSelfAssessmentDuePence)} (first Payment on Account estimate: ${formatPenceAsGbp(stEx.suggestedFirstPaymentOnAccountPence)}).`,
      },
    },

    'self-assessment-tax': {
      id: 'self-assessment-tax',
      intro:
        'Estimate your 2026/27 UK Self Assessment tax return bill across PAYE salary, self-employed profits, dividends, savings interest, and pension relief, plus Payments on Account.',
      assumptions: [
        'Outputs are planning estimates and may differ from your final HMRC Self Assessment calculation.',
        '2026/27 dividend rates (10.75% / 35.75% / 39.35%) and £500 allowance applied to taxable dividends.',
        'PAYE tax already deducted is estimated automatically from entered PAYE salary on a 1257L basis.',
      ],
      methodology:
        'Combines PAYE income and self-employed profits for non-savings Income Tax, then taxes savings interest (after Starting Rate & Personal Savings Allowance) and dividends in the upper slice. Subtracts estimated PAYE tax paid at source and adds Class 4 NI and any additional student loan balance.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How is Self Assessment tax calculated?',
          answer:
            'HMRC adds up your taxable income from employment, self-employment profits, dividends, savings, and property, deducts allowable reliefs such as pension contributions, applies your Personal Allowance and tax bands, adds Class 4 NI, and subtracts tax already paid via PAYE.',
        },
        {
          question: 'When do Self Assessment Payments on Account apply?',
          answer:
            'If your Self Assessment bill is over £1,000 (and less than 80% was collected at source via PAYE), HMRC requires two advance instalments toward next year’s bill—50% by 31 January and 50% by 31 July.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Self Assessment tax returns', url: 'https://www.gov.uk/self-assessment-tax-returns' },
        { label: 'GOV.UK: Tax on dividends', url: 'https://www.gov.uk/tax-on-dividends' },
      ],
      workedExample: {
        title: 'Worked Example: £35,000 PAYE + £25,000 Self-Employed Profit (rUK)',
        scenario: '£35,000 PAYE salary plus £30,000 turnover / £5,000 expenses.',
        rows: [
          { label: 'Combined non-savings income', value: formatPenceAsGbp(saEx.totalNonSavingsIncomePence) },
          { label: 'Total Income Tax (combined)', value: formatPenceAsGbp(saEx.totalIncomeTaxPence) },
          { label: 'Class 4 NI (on £25k profit only)', value: formatPenceAsGbp(saEx.class4NiPence) },
          { label: 'Estimated balance due via SA', value: formatPenceAsGbp(saEx.estimatedSelfAssessmentDuePence) },
        ],
        conclusion: `Estimated Self Assessment bill after estimated PAYE credit is ${formatPenceAsGbp(saEx.estimatedSelfAssessmentDuePence)}.`,
      },
    },

    vat: {
      id: 'vat',
      intro:
        'Add or remove UK VAT (20% standard rate, 5% reduced rate, or 0%) from net or gross amounts instantly for 2026/27 invoices and receipts.',
      assumptions: [
        '2026/27 UK VAT registration threshold is £90,000 rolling 12-month taxable turnover.',
        'Deregistration threshold is £88,000.',
      ],
      methodology:
        'To add VAT, Net × (1 + rate) = Gross. To remove VAT from a VAT-inclusive gross total, Net = Gross ÷ (1 + rate), and VAT = Gross − Net.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate VAT from gross amount?',
          answer:
            'For the standard 20% UK VAT rate, divide the gross VAT-inclusive amount by 1.2 to get the net figure, then subtract net from gross to find the VAT. Never multiply gross by 0.8, which understates the net price.',
        },
        {
          question: 'When must a UK business register for VAT in 2026/27?',
          answer:
            'You must register for VAT with HMRC if your taxable turnover over any rolling 12-month period exceeds £90,000, or if you expect it to cross £90,000 in the next 30 days alone. You can also register voluntarily below £90,000.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: VAT rates and thresholds', url: 'https://www.gov.uk/vat-rates' },
      ],
      workedExample: {
        title: 'Worked Example: Removing 20% VAT from £1,200 Gross',
        scenario: 'VAT-inclusive invoice of £1,200.00 at 20% standard rate.',
        rows: [
          { label: 'Gross total', value: formatPenceAsGbp(vatEx.grossAmountPence) },
          { label: 'Net amount (£1,200 ÷ 1.2)', value: formatPenceAsGbp(vatEx.netAmountPence) },
          { label: 'VAT element (20%)', value: formatPenceAsGbp(vatEx.vatAmountPence) },
        ],
        conclusion: `Removing 20% VAT from £1,200.00 leaves ${formatPenceAsGbp(vatEx.netAmountPence)} net and ${formatPenceAsGbp(vatEx.vatAmountPence)} VAT.`,
      },
    },

    'national-insurance': {
      id: 'national-insurance',
      intro:
        'Calculate 2026/27 UK National Insurance contributions with Class 1 employee (PAYE) and Class 4 / Class 2 self-employed rules clearly separated.',
      assumptions: [
        'Employee Class 1 assumes Category A (8% £12,570–£50,270; 2% above £50,270).',
        'Self-employed Class 4 applies 6% (£12,570–£50,270) and 2% above £50,270.',
      ],
      methodology:
        'Employee Class 1 NI is assessed per pay period using official weekly, monthly, or annual thresholds. Self-employed Class 4 NI is assessed on annual taxable profits.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How is National Insurance calculated in the UK?',
          answer:
            'PAYE employees pay Class 1 NI per pay period at 8% on earnings between £12,570 and £50,270 (annual equivalent) and 2% above. Self-employed workers pay Class 4 NI on annual profits at 6% and 2% above the same thresholds.',
        },
        {
          question: 'Do Scottish taxpayers pay different National Insurance rates?',
          answer:
            'No. While Scottish Income Tax uses different bands and rates, National Insurance is reserved UK-wide—employees and self-employed workers in Scotland pay identical Class 1, Class 2, and Class 4 NI thresholds and rates as the rest of the UK.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: National Insurance rates', url: 'https://www.gov.uk/national-insurance-rates-letters' },
      ],
      workedExample: {
        title: 'Worked Example: £42,000 Employee Class 1 NI (Category A)',
        scenario: 'Annual PAYE salary of £42,000, Category A.',
        rows: [
          { label: 'Earnings in 8% band (£42,000 − £12,570)', value: formatPenceAsGbp(niEx.mainBandPence) },
          { label: 'Annual Class 1 Employee NI due', value: formatPenceAsGbp(niEx.periodNiPence) },
          { label: 'Monthly Class 1 Employee NI', value: formatPenceAsGbp(Math.round(niEx.periodNiPence / 12)) },
        ],
        conclusion: `Annual employee Class 1 NI is ${formatPenceAsGbp(niEx.periodNiPence)} (${formatPenceAsGbp(Math.round(niEx.periodNiPence / 12))}/month).`,
      },
    },

    'employer-ni': {
      id: 'employer-ni',
      intro:
        'Calculate 2026/27 UK Employer Class 1 Secondary National Insurance contributions (15% above £5,000), including under-21, apprentice, veteran reliefs and the £10,500 Employment Allowance.',
      assumptions: [
        '2026/27 secondary Employer NI rate is 15% above the £5,000/year (£417/month, £96/week) Secondary Threshold.',
        'Categories M (under 21), H (apprentice under 25), and V (veteran year 1) are 0% up to £50,270.',
        'Employment Allowance is up to £10,500/year per eligible employer, not per employee.',
      ],
      methodology:
        'Calculates earnings above the applicable category threshold multiplied by 15%, then optionally offsets up to £10,500 of annual Employment Allowance.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate employers NI in 2026/27?',
          answer:
            'For standard Category A employees, subtract the £5,000 annual Secondary Threshold (£417/month or £96/week) from gross pay and multiply by 15%. Eligible businesses can offset up to £10,500 across their total annual payroll using the Employment Allowance.',
        },
        {
          question: 'Which employees qualify for 0% Employer NI up to £50,270?',
          answer:
            'Employers pay 0% secondary Class 1 NI on earnings up to £50,270/year (£4,189/month) for employees under age 21 (Category M), qualifying apprentices under 25 (Category H), and qualifying armed forces veterans during their first 12 months of civilian employment (Category V).',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027', url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027' },
      ],
      workedExample: {
        title: 'Worked Example: £40,000 Employee (Category A, No Allowance)',
        scenario: '£40,000 annual salary, standard Category A, Employment Allowance excluded.',
        rows: [
          { label: 'Gross annual salary', value: formatPenceAsGbp(40_000_00) },
          { label: 'Chargeable above £5,000 ST', value: formatPenceAsGbp(35_000_00) },
          { label: 'Employer NI at 15%', value: formatPenceAsGbp(erNiEx.annualEmployerNiDuePence) },
        ],
        conclusion: `Annual Employer Class 1 NI equals ${formatPenceAsGbp(erNiEx.annualEmployerNiDuePence)}.`,
      },
    },

    'employment-cost': {
      id: 'employment-cost',
      intro:
        'Calculate the total UK cost to employ a staff member in 2026/27, combining gross salary, 15% Employer National Insurance, and workplace pension contributions without double counting.',
      assumptions: [
        'Adds Employer NI (15% above £5,000) and Employer Pension once onto base gross salary.',
        'Qualifying earnings pension basis applies to pay between £6,240 and £50,270.',
      ],
      methodology:
        'Total Cost = Contractual Gross Salary + Secondary Class 1 Employer NI + Employer Pension Contribution + any optional non-statutory benefits.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How much does it cost to employ someone in the UK?',
          answer:
            'In 2026/27, hiring a full-time employee costs base gross salary plus 15% Employer NI on earnings above £5,000 and at least 3% employer pension on qualifying earnings (£6,240–£50,270)—typically adding 13% to 17% on top of salary before Employment Allowance.',
        },
        {
          question: 'Does employee salary sacrifice reduce total employment cost?',
          answer:
            'Yes. Because contractual salary sacrifice lowers gross salary subject to secondary Class 1 NI, employers save 15% Employer NI on every pound an employee sacrifices into a pension or EV scheme, offsetting payroll costs.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027', url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027' },
      ],
      workedExample: {
        title: 'Worked Example: £40,000 Salary + 3% Qualifying Earnings Pension',
        scenario: 'Category A employee earning £40,000 with statutory minimum 3% employer pension.',
        rows: [
          { label: 'Base gross salary', value: formatPenceAsGbp(empCostEx.contractualGrossAfterSacrificePence) },
          { label: 'Employer NI (15% over £5,000)', value: formatPenceAsGbp(empCostEx.employerNiAnnualPence) },
          { label: 'Employer pension (3% qualifying)', value: formatPenceAsGbp(empCostEx.employerPensionContributionPence) },
          { label: 'Total cost to employer', value: formatPenceAsGbp(empCostEx.totalEmployerCostAnnualPence) },
        ],
        conclusion: `Total annual employment cost is ${formatPenceAsGbp(empCostEx.totalEmployerCostAnnualPence)}.`,
      },
    },
  };
}
