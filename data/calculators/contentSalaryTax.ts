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
import { calculateIr35Comparison } from '@/lib/calculations/ir35Engine';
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

  const freelanceEx = calculateSelfEmployedTax({
    annualTurnoverPence: 45_000_00,
    allowableExpensesPence: 0,
    expenseMode: 'actual',
    region: 'rUK',
  });

  const vatEx = calculateVat({
    amountPence: 1_200_00,
    operation: 'remove',
    vatRatePercent: 20,
  });

  const niEx = calculateClass1EmployeeNi(35_000_00, 'annual', config, 'A');
  const erNiEx = calculateClass1EmployerNi(40_000_00, 'annual', 'A', false, config);
  const empCostEx = calculateEmployeePayroll({
    annualGrossSalaryPence: 40_000_00,
    region: 'rUK',
    pensionBasis: 'qualifying-earnings',
    employerPensionPercent: 3,
  });

  const ir35Ex = calculateIr35Comparison({
    taxYearId: '2026-27',
    rateMode: 'day-rate',
    dayRatePence: 500_00,
    daysPerWeek: 5,
    weeksPerYear: 46,
    region: 'rUK',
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
          question: 'How to calculate take home pay?',
          answer:
            'Start with annual gross pay, subtract any salary sacrifice or Net Pay pension contributions, deduct your Personal Allowance (£12,570 on 1257L), apply rUK or Scottish Income Tax bands, then subtract Class 1 National Insurance and any student loan repayments.',
        },
        {
          question: 'How do I calculate take home pay?',
          answer:
            'Enter your gross salary, pay frequency, UK region, tax code, pension scheme, and student loan plan into the calculator. Monthly take-home divides annual net pay by 12, applying 8% NI between £12,570 and £50,270 and 2% above.',
        },
        {
          question: 'How to calculate pay after taxes?',
          answer:
            'Deduct your £12,570 Personal Allowance, charge 20%/40%/45% Income Tax across England, Wales and Northern Ireland bands (or 19%–48% in Scotland), and subtract 8%/2% Class 1 Employee National Insurance.',
        },
        {
          question: 'How can I calculate my take home pay after taxes?',
          answer:
            'Use the 2026/27 interactive calculator to enter salary, bonuses, workplace pensions, and student loan plans (Plans 1, 2, 4, 5 and Postgraduate) for instant yearly, monthly, four-weekly, and weekly net pay.',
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
            'Divide your annual gross salary by your total annual paid hours (weekly contracted hours multiplied by 52 weeks). For example, £30,000 divided by 1,950 hours (37.5 hours × 52 weeks) equals £15.38 per hour gross.',
        },
        {
          question: 'How to calculate annual salary to hourly wage?',
          answer:
            'Divide your annual salary by 52 weeks (or 52.143 calendar weeks) to find weekly gross pay, then divide by your weekly hours. Dividing by 46.4 worked weeks instead shows your effective rate per physically worked hour excluding 5.6 weeks of holiday.',
        },
        {
          question: 'How to calculate hourly wage from yearly salary?',
          answer:
            'Confirm your contracted paid hours per week excluding unpaid meal breaks, multiply by 52 paid weeks, and divide your yearly salary by that annual hours figure. A £35,000 salary over 40 hours a week (2,080 hours) equals £16.83/hour.',
        },
        {
          question: 'How to calculate your hourly wage from salary?',
          answer:
            'Switch to Salary to hourly mode, enter your annual, monthly, or weekly gross pay alongside weekly hours, and apply your 2026/27 tax code, pension, and student loan plan to view both gross and net take-home hourly rates.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: National Minimum Wage and National Living Wage rates', url: 'https://www.gov.uk/national-minimum-wage-rates' },
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
        { label: 'GOV.UK: Repaying your student loan', url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay' },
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
        'Use this 2026/27 salary to hourly rate calculator UK to convert your annual salary and regular bonuses into exact gross and net hourly, daily, weekly, and monthly pay. Whether comparing full-time salaries, term-time contracts, or freelance day rates, you can switch instantly into rate per hour to salary calculator mode to work backwards from any hourly wage.',
      introExtended: [
        'To use the calculator, choose your conversion direction, enter your annual gross salary (or hourly rate), weekly contracted hours, and working days per week. Standard salaried jobs are calculated across 52 paid weeks (since statutory 5.6 weeks of paid annual leave are included), while switching to 52.143 calendar weeks (365 days divided by 7) matches exact HMRC payroll audit formulas, and 46.4 physically worked weeks reveals your true rate per hour actually worked excluding statutory leave.',
        'For accurate 2026/27 take-home pay (6 April 2026 to 5 April 2027), expand the tax and deduction options to choose England, Wales & Northern Ireland or Scottish Income Tax bands, apply a custom PAYE tax code (standard 1257L or S1257L), switch between Employed Class 1 NI and Self-Employed Class 4 NI, model Salary Sacrifice, Net Pay, or Relief at Source pensions, and select Student Loan Plans 1, 2, 4, 5, or Postgraduate Loans.',
        'Every calculation checks your gross hourly equivalent against verified April 2026 UK National Minimum Wage and National Living Wage rates (£12.71/hr for age 21+, £10.85/hr for ages 18–20, and £8.00/hr for under-18s and eligible apprentices) and displays daily rates across both your chosen weekly shift pattern and the 253 UK working-day benchmark.',
        'For quick context before you calculate: on a standard 37.5-hour week (52 weeks = 1,950 hours), a £30,000 salary equates to £15.38/hr gross, £39,000 equals £20.00/hr gross, and £50,000 equals £25.64/hr gross—while on a 40-hour contract (2,080 hours), those figures adjust to £14.42/hr, £18.75/hr, and £24.04/hr. Expand the worked results breakdown below the inputs to compare your gross rate against your true take-home hourly rate after £12,570 Personal Allowance, Income Tax, National Insurance, and pension contributions.',
      ],
      assumptions: [
        'Compares 52 paid weeks (salaried contracts with 5.6 weeks paid holiday), 52.143 calendar weeks (365 ÷ 7), or 46.4 physically worked weeks (excluding 5.6 weeks leave), plus custom term-time weeks.',
        'Net hourly pay applies 2026/27 PAYE (1257L/S1257L or custom tax code, including the £100,000 Personal Allowance taper) or Self-Employed Class 4 NI (6% / 2%), plus Student Loans (Plans 1, 2, 4, 5 & Postgrad) and pension tax relief.',
        'Checks gross and post-sacrifice hourly pay against verified April 2026 statutory minimum wages: £12.71/hr (21+), £10.85/hr (18–20), and £8.00/hr (under 18 and apprentices).',
      ],
      methodology:
        'Effective annual hours multiply weekly hours by (contracted weeks minus excluded unpaid weeks). Total gross pay (salary plus optional bonus) is divided by effective annual hours using Decimal.js half-up rounding, while net hourly pay divides 2026/27 take-home pay from our UK Payroll or Self-Employed engine across those same annual hours.',
      roundingPolicy:
        'Hourly, daily, weekly, monthly (annual ÷ 12), and annual figures round half-up to the nearest penny (£0.01). Student loan annual repayments floor to whole pounds. Estimate only — not tax advice.',
      extraSections: [
        {
          heading: 'Annual Salary to Hourly Wage',
          paragraphs: [
            'To find an annual salary equivalent per hour in the UK, divide annual gross pay (plus contractual bonus) by your annual paid hours: Annual Salary ÷ (Hours per Week × Weeks per Year). On a £39,000 salary over 37.5 hours a week and 52 paid weeks (1,950 hours), the gross hourly rate is £20.00/hr.',
          ],
          subSections: [
            {
              subheading: '52 Paid Weeks vs 52.143 Calendar Weeks vs 46.4 Worked Weeks',
              paragraphs: [
                'Most UK payroll teams divide by 52 weeks because statutory 5.6 weeks (28 days) of annual leave are paid. Using 52.143 weeks (365 ÷ 7) aligns with exact calendar-year payroll checks (£19.95/hr on £39,000), whereas dividing by 46.4 worked weeks shows your rate per physically worked hour (£22.41/hr) when benchmarking against contractors.',
              ],
            },
            {
              subheading: 'Part-Time, Term-Time & 253 Working-Day Daily Pay',
              paragraphs: [
                'Part-time and term-time staff can enter their actual contracted weekly hours (including below 16 hours/week) and select Custom paid & unpaid weeks. For Monday–Friday comparisons, the results table displays both your custom days-per-week daily rate and the 253 UK working-day daily equivalent.',
              ],
            },
          ],
        },
        {
          heading: 'Hourly Rate to Annual Salary',
          paragraphs: [
            'Switching the toggle at the top turns this tool into a rate per hour to salary calculator. Multiply your gross hourly pay by your contracted weekly hours and working weeks to reveal annual, monthly, weekly, and daily gross pay alongside full 2026/27 PAYE net take-home figures.',
          ],
          subSections: [
            {
              subheading: 'Employed PAYE vs Self-Employed Contractors',
              paragraphs: [
                'Toggle between Employed (PAYE with Class 1 NI at 8% from £12,570 to £50,270 and 2% above) and Self-Employed (Class 4 NI at 6% / 2%) as well as England/Wales/NI vs Scottish Income Tax bands (19%–48%) to compare permanent employment offers against hourly contract rates fairly.',
              ],
            },
            {
              subheading: 'Workplace Pensions & Salary Sacrifice Savings',
              paragraphs: [
                'UK auto-enrolment sets an 8% minimum contribution (5% employee, 3% employer). Modelling Salary Sacrifice deducts pension contributions before Income Tax, NI, and Student Loans—highlighting both your tax/NI savings and whether sacrificed pay remains above your statutory minimum hourly floor.',
              ],
            },
          ],
        },
        {
          heading: 'National Minimum Wage Comparison',
          paragraphs: [
            'From 1 April 2026, UK statutory wage floors are £12.71/hr for workers aged 21 and over (National Living Wage), £10.85/hr for ages 18–20, and £8.00/hr for under-18s and eligible first-year apprentices. Unpaid overtime, uniform costs, or salary sacrifice deductions cannot reduce average hourly pay in a pay reference period below these legal minimums.',
          ],
        },
        {
          heading: 'Student Loan Impact on Hourly Wage',
          paragraphs: [
            'If you hold a UK Student Loan, repayments reduce your net take-home hourly rate once annual earnings pass the verified 2026/27 thresholds: 9% above £26,900 (Plan 1), £29,385 (Plan 2), £33,795 (Plan 4 Scotland), or £25,000 (Plan 5), plus 6% above £21,000 for Postgraduate Loans. Custom tax codes (such as S1257L, BR, or 0T) also adjust monthly and hourly tax deductions automatically.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How to calculate hourly rate from an annual salary?',
          answer:
            'To calculate your hourly rate from an annual salary in the UK, divide your annual gross salary by your contracted weeks per year (typically 52 weeks including paid holiday, or 52.143 for an exact 365-day year) and divide by your weekly hours. For example, £30,000 ÷ (52 × 37.5 hours) equals £15.38/hr gross (or £15.34/hr on 52.143 weeks).',
        },
        {
          question: 'How to calculate hourly rate from salary?',
          answer:
            'Multiply your normal paid hours per week by 52 paid weeks (or 46.4 worked weeks if excluding 5.6 weeks of statutory annual leave), then divide your gross salary plus any regular taxable bonus by that annual hours total. Expand the tax, pension, and student loan options above to see your net take-home hourly rate after 2026/27 deductions.',
        },
        {
          question: 'How do you calculate a salary to an hourly rate?',
          answer:
            'Use the formula Hourly Rate = Annual Salary ÷ (Weekly Hours × Weeks per Year). While gross hourly rate uses pre-tax pay, your net hourly rate is lower once 2026/27 Income Tax (Personal Allowance £12,570), Class 1 or Class 4 National Insurance, workplace pensions, and any Student Loan repayments (Plans 1, 2, 4, 5 or Postgraduate) are deducted.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Calculating the National Minimum Wage', url: 'https://www.gov.uk/guidance/calculating-the-minimum-wage/calculating-the-minimum-wage' },
        { label: 'GOV.UK: National Minimum Wage and National Living Wage rates', url: 'https://www.gov.uk/national-minimum-wage-rates' },
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
        { label: 'GOV.UK: National Insurance rates and allowances', url: 'https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions' },
        { label: 'GOV.UK: Repaying your student loan — thresholds', url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay' },
        { label: 'GOV.UK: Holiday entitlement rights', url: 'https://www.gov.uk/holiday-entitlement-rights' },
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
        'Use our free UK overtime pay calculator for the 2026/27 tax year to calculate gross and net overtime across single or multiple shift multipliers (1.25x, 1.33x, 1.5x, 2x, or custom), check National Minimum Wage compliance, and estimate marginal Income Tax, Class 1 National Insurance, pension, and student loan deductions.',
      assumptions: [
        'Uses 2026/27 UK PAYE rules (Personal Allowance £12,570, Class 1 NI 8% / 2% on £12,570–£50,270, Student Loan Plans 1/2/4/5 and Postgraduate Loan).',
        'Checks average hourly pay (normal pay + overtime ÷ total hours) against 2026/27 statutory minimum wage rates (21+ £12.71/hr, 18–20 £10.85/hr, Under 18 & Apprentice £8.00/hr).',
        'Employers are not legally required to pay enhanced overtime multipliers unless agreed in your employment contract.',
      ],
      methodology:
        'Each overtime row multiplies your base hourly rate (or annual salary ÷ contracted hours ÷ 52) by the chosen multiplier and hours. When PAYE tax impact is enabled, our engine compares annualised payroll before and after overtime to isolate marginal Income Tax, Class 1 NI, student loan, and pension deductions.',
      roundingPolicy: 'All currency outputs round half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Overtime and UK Holiday Pay Rules',
          paragraphs: [
            'Under the Working Time Regulations and UK employment law, regular guaranteed or non-guaranteed overtime should generally be factored into normal remuneration for the first 4 weeks of statutory annual leave. For irregular-hours and part-year workers, rolled-up holiday pay can be calculated at 12.07% of qualifying earnings.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How do you calculate overtime pay?',
          answer:
            'To calculate overtime pay in the UK, multiply your base hourly rate by your contractual multiplier (such as 1.5 for time-and-a-half or 2.0 for double-time) and by the overtime hours worked. UK law sets no statutory minimum overtime multiplier, so enhanced rates depend on your contract, while your average hourly pay across all hours must still meet the 2026/27 National Minimum Wage (£12.71/hr for age 21+).',
        },
        {
          question: 'How do I calculate overtime pay?',
          answer:
            'Enter your standard hourly rate (or annual salary and contracted weekly hours), add one or more overtime rows with hours and multipliers, and enable 2026/27 deductions to see your net take-home overtime pay after Income Tax, National Insurance, pension, and student loan repayments.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Overtime — your rights', url: 'https://www.gov.uk/overtime-your-rights' },
        { label: 'GOV.UK: National Minimum Wage rates', url: 'https://www.gov.uk/national-minimum-wage-rates' },
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
      ],
      workedExample: {
        title: 'Worked Example: 10 Overtime Hours at 1.5x on £18.00/hr (£35k Base)',
        scenario: 'Base rate £18.00/hr, 10 hours at 1.5x, regular rUK salary £35,000 on 1257L.',
        rows: [
          { label: 'Overtime hourly rate (1.5x)', value: formatPenceAsGbp(overtimeEx.overtimeHourlyRatePence) },
          { label: 'Gross overtime pay', value: formatPenceAsGbp(overtimeEx.grossOvertimePayPence) },
          { label: 'Marginal Income Tax (20%)', value: `-${formatPenceAsGbp(overtimeEx.estimatedExtraTaxPence)}` },
          { label: 'Marginal Employee NI (8%)', value: `-${formatPenceAsGbp(overtimeEx.estimatedExtraNiPence)}` },
          { label: 'Estimated net overtime pay', value: formatPenceAsGbp(overtimeEx.estimatedNetOvertimePayPence) },
        ],
        conclusion: `You keep an estimated ${formatPenceAsGbp(overtimeEx.estimatedNetOvertimePayPence)} after marginal 2026/27 Income Tax and NI.`,
      },
    },

    'student-loan-repayment': {
      id: 'student-loan-repayment',
      intro:
        'Calculate 2026/27 UK student loan repayments across Plan 1, Plan 2, Plan 4 (Scotland), Plan 5, and Postgraduate Loans, including simultaneous repayments.',
      introExtended: [
        'UK student loan repayments work like an income-contingent payroll deduction rather than a fixed monthly loan instalment. Once your gross annual or monthly earnings cross your plan’s 2026/27 threshold (6 April 2026 to 5 April 2027), HMRC instructs your employer to deduct 9% of earnings above the threshold for undergraduate plans (Plans 1, 2, 4, or 5) and 6% above £21,000 for Postgraduate Master’s or Doctoral loans.',
        'If you hold both an undergraduate plan and a Postgraduate Loan, both deductions run concurrently at a combined marginal rate of 15% above the higher threshold. Use the calculator above to compare annual, monthly, and weekly deductions or see how a pay rise, bonus, or salary sacrifice pension alters what leaves your payslip.',
      ],
      assumptions: [
        'Uses verified 2026/27 annual thresholds: Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 (£33,795), Plan 5 (£25,000), Postgraduate (£21,000).',
        'Assumes constant annual earnings; monthly/weekly PAYE deductions can vary if you receive a one-off bonus or overtime spike.',
        'Repayments apply independently per PAYE employment unless reconciled through Self Assessment.',
      ],
      methodology:
        'Income above each selected plan threshold is multiplied by 9% (for Plans 1, 2, 4, and 5) or 6% (for Postgraduate Loans). If you hold both an undergraduate plan and a Postgraduate Loan, both deductions run concurrently.',
      roundingPolicy: 'HMRC payroll student loan deductions round down to the nearest whole pound.',
      extraSections: [
        {
          heading: '2026/27 UK Student Loan Thresholds & Plan Comparison',
          paragraphs: [
            'Each UK student finance cohort follows a distinct repayment threshold and write-off schedule in 2026/27. Plan 1 (pre-September 2012 England/Wales starters and Northern Ireland borrowers) starts at £26,900/year (£2,241.66/month). Plan 2 (2012–2023 England/Wales starters) starts at £29,385/year (£2,448.75/month). Plan 4 (Scottish SAAS borrowers) has the highest threshold at £33,795/year (£2,816.25/month).',
            'Plan 5 (introduced for new England undergraduates starting from August 2023) applies a lower threshold of £25,000/year (£2,083.33/month) with a 40-year write-off term. Meanwhile, Postgraduate Master’s and Doctoral Loans deduct 6% above £21,000/year (£1,750/month). Because PAYE checks earnings strictly inside each pay period, receiving a large bonus in a single month can trigger deductions even when your full-year salary stays below the annual threshold.',
          ],
        },
        {
          heading: 'Salary Sacrifice, Self Assessment & Overpayment Refunds',
          paragraphs: [
            'How you contribute to a workplace pension directly affects student loan deductions. Contractual Salary Sacrifice lowers the gross salary reported for student loan calculations, reducing repayments by 9% (or 15% with a Postgraduate Loan) of every sacrificed pound. By contrast, Net Pay and Relief at Source pension contributions still leave your student loan deduction unchanged on full gross pay.',
            'If you file Self Assessment—for instance as a sole trader or landlord—your repayments are calculated on total annual taxable income (including unearned rental or dividend income if unearned income exceeds £2,000), minus any PAYE student loan deductions already collected. If seasonal bonuses or changing jobs cause you to overpay across the tax year, you can request a refund directly from the Student Loans Company after 5 April.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How are student loan repayments calculated in the UK?',
          answer:
            'You repay 9% of gross income above your undergraduate plan threshold (Plan 1 £26,900, Plan 2 £29,385, Plan 4 £33,795, or Plan 5 £25,000 in 2026/27), plus 6% above £21,000 for Postgraduate Loans. Repayments stop automatically once the loan is cleared or reaches its write-off age, and £0 is deducted in pay periods below the threshold.',
        },
        {
          question: 'Can salary sacrifice reduce my UK student loan deductions?',
          answer:
            'Yes. Unlike Net Pay or Relief at Source pensions, contractual salary sacrifice lowers your gross pay for student loan assessment, reducing monthly repayments by 9% (or 15% with a Postgraduate Loan) of the sacrificed amount while keeping the balance repayable over the loan term.',
        },
        {
          question: 'What happens if I have both a Plan 2 and a Postgraduate Loan?',
          answer:
            'Both plans are collected at the same time on your payslip rather than sequentially. On earnings between £21,000 and £29,385 you repay 6% toward your Postgraduate Loan, and on every pound above £29,385 you repay 15% combined (9% Plan 2 plus 6% Postgraduate).',
        },
        {
          question: 'Why did a monthly bonus trigger student loan deductions when I earn under the annual limit?',
          answer:
            'PAYE student loan deductions are non-cumulative and checked against weekly or monthly thresholds (such as £2,448.75/month on Plan 2) per payslip. If a commission or bonus pushes one month over the monthly threshold, payroll deducts 9% on that month’s excess—though you can reclaim overpayments from SLC after the tax year ends if annual total earnings stay under the yearly threshold.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Repaying your student loan — thresholds', url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay' },
        { label: 'SLC: Claiming a student loan refund', url: 'https://www.gov.uk/repaying-your-student-loan/getting-a-refund' },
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
        'Compulsory Class 2 NI is abolished; profits at or above £7,105 receive automatic NI credit, while optional voluntary Class 2 is £3.65/week (£189.80/year).',
        'Checks rolling turnover against the £90,000 VAT registration threshold and 6 April 2026 (£50,000) Making Tax Digital threshold.',
      ],
      methodology:
        'Taxable profit equals turnover minus allowable expenses (or £1,000 Trading Allowance if selected). Taxable profit is stacked on top of any PAYE salary to apply regional Income Tax bands, while Class 4 NI applies strictly to self-employed profits.',
      roundingPolicy: 'Tax and Class 4 NI amounts round half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Freelance & Side-Hustle Income vs Combined PAYE Tax',
          paragraphs: [
            'If you earn self-employed income alongside a salaried PAYE job, HMRC stacks your freelance or side-hustle trading profit on top of your PAYE earnings when setting your marginal Income Tax band (20%/40%/45% in rUK, or Scottish bands), while assessing 6%/2% Class 4 National Insurance strictly on your self-employed profits above £12,570.',
            'Enter your PAYE salary above to see how combined income affects your Self Assessment bill, or use our dedicated Freelance Tax Calculator at /freelance-tax-calculator/ if you work primarily on freelance day rates or hourly client billing.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How to calculate self employment tax?',
          answer:
            'Subtract allowable business expenses (or the £1,000 trading allowance) from turnover to find taxable profit. Deduct your £12,570 Personal Allowance, apply regional Income Tax bands, add 6%/2% Class 4 National Insurance on profit, and include any Student Loan repayments due via Self Assessment.',
        },
        {
          question: 'How do I calculate self employment tax?',
          answer:
            'Work out your taxable profit first, then apply Income Tax (20% basic, 40% higher, 45% additional in rUK) and Class 4 NI (6% from £12,570 to £50,270 and 2% above). On £30,000 profit in England for 2026/27, that equals £3,486.00 Income Tax plus £1,045.80 Class 4 NI (£4,531.80 total).',
        },
        {
          question: 'How do you calculate self employment tax?',
          answer:
            'If you also have a PAYE job, add your salary and self-employed profit together for Income Tax and Student Loans, then subtract PAYE tax already paid. Class 4 NI is assessed separately on self-employed profit only, and 50% Payments on Account apply if the Self Assessment tax and Class 4 bill exceeds £1,000.',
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
        'Calculate UK sole trader taxable profit from annual turnover and allowable expenses, plus 2026/27 Income Tax, Class 4 and voluntary Class 2 NI, student loans, pension relief, quarterly/monthly set-aside, and Limited Company comparison.',
      assumptions: [
        'Uses verified 2026/27 UK (1257L) and Scottish (S1257L) Income Tax bands, £12,570 Personal Allowance, and Class 4 NI (6% / 2%).',
        'Compulsory Class 2 NI is abolished; profits of £7,105+ earn an automatic £0 NI credit, with optional £3.65/week (£189.80/year) voluntary Class 2 below £7,105.',
        'Limited Company comparison models 19%–25% Corporation Tax, 15% Employer NI above £5,000, and 10.75%/35.75%/39.35% dividend tax rates above the £500 allowance.',
        'Includes Payments on Account indicator for Income Tax plus Class 4 NI bills exceeding £1,000, plus £90,000 VAT and £50,000 MTD checks.',
      ],
      methodology:
        'Deducts allowable expenses (or £1,000 Trading Allowance) from gross turnover to determine taxable profit, then runs our shared UK Self-Employed Tax Engine for Income Tax, Class 4/Class 2 NI, student loans, and Payments on Account alongside a live 2026/27 Limited Company extraction model.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Limited Company vs Sole Trader Tax (Explanatory Overview)',
          paragraphs: [
            'As a sole trader, you and your business are legally the same entity: you pay Income Tax and Class 4 National Insurance on all taxable business profits, whether you leave cash in the business bank account or spend it personally.',
            'By contrast, a Limited Company pays 19% to 25% Corporation Tax on profits, 15% Employer NI on director salary above £5,000, and 2026/27 dividend tax of 10.75%, 35.75%, or 39.35% above the £500 Dividend Allowance when profits are extracted. Higher-profit businesses should consult a qualified accountant before incorporating.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How much tax will I pay sole trader calculator?',
          answer:
            'In 2026/27, sole traders pay 0% on profits up to £12,570, then 20% Income Tax plus 6% Class 4 NI (26% combined in England, Wales and NI) up to £50,270, and 40% Income Tax plus 2% Class 4 NI (42% combined) from £50,271 to £100,000. On £50,000 taxable profit in England, Wales or NI, total tax and NI is £9,731.80, leaving £40,268.20 take-home profit.',
        },
        {
          question: 'How to calculate sole trader tax?',
          answer:
            'Subtract allowable business expenses (or the £1,000 Trading Allowance if higher) from your annual turnover to find taxable profit. Deduct your £12,570 Personal Allowance, apply UK or Scottish Income Tax bands, add 6% Class 4 NI between £12,570 and £50,270 (2% above £50,270), plus any Student Loan repayments on combined income.',
        },
        {
          question: 'How to calculate tax as a sole trader?',
          answer:
            'Start with gross business sales for 6 April 2026 to 5 April 2027, deduct wholly and exclusively business costs, apply your personal tax bands and Class 4 National Insurance, and deduct any PAYE tax already paid if you also have employment. Where your Self Assessment Income Tax plus Class 4 NI exceeds £1,000, budget an extra 50% on 31 January for your first Payment on Account.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Set up as a sole trader', url: 'https://www.gov.uk/set-up-sole-trader' },
        { label: 'GOV.UK: Expenses if you’re self-employed', url: 'https://www.gov.uk/expenses-if-youre-self-employed' },
        { label: 'GOV.UK: Self-employed National Insurance rates', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
        { label: 'GOV.UK: Corporation Tax rates and reliefs', url: 'https://www.gov.uk/corporation-tax-rates' },
        { label: 'GOV.UK: VAT registration threshold', url: 'https://www.gov.uk/register-for-vat' },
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
        conclusion: `Total estimated bill is ${formatPenceAsGbp(stEx.estimatedSelfAssessmentDuePence)} (quarterly set-aside ${formatPenceAsGbp(stEx.quarterlySetAsidePence)}; first Payment on Account estimate: ${formatPenceAsGbp(stEx.suggestedFirstPaymentOnAccountPence)}).`,
      },
    },

    'self-assessment-tax': {
      id: 'self-assessment-tax',
      intro:
        'Estimate your 2026/27 UK Self Assessment tax return bill across PAYE salary, P11D benefits, self-employment profits, rental property income, pensions, dividends, savings interest, Gift Aid, and CIS deductions, plus Balancing Payment and Payments on Account.',
      assumptions: [
        'Uses verified 2026/27 UK (1257L) and Scottish (S1257L) tax bands, £12,570 Personal Allowance with £100,000 taper, and Class 4 NI (6% / 2%).',
        'Applies £1,000 Trading Allowance and £1,000 Property Allowance automatically where advantageous, plus £500 Dividend Allowance (10.75% / 35.75% / 39.35%) and Personal Savings Allowance.',
        'Gift Aid donations and Relief at Source personal pensions gross up ÷ 0.8 to extend basic-rate bands and reduce Adjusted Net Income.',
        'PAYE tax already paid is auto-estimated from entered salary/tax code unless you enter an exact P60/payslip override, with CIS and prior Payments on Account deducted to reach your Balancing Payment.',
      ],
      methodology:
        'Aggregates non-savings income (PAYE, P11D, self-employed profit, rental profit, taxable pension/other) for Income Tax in UK or Scottish bands, then taxes savings interest (Starting Rate & PSA) and dividends in the upper slice. Adds Class 4 / voluntary Class 2 NI on trading profit and Student Loans, then subtracts PAYE, CIS, and prior Payments on Account.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [
        {
          heading: 'Balancing Payment vs Payments on Account Explained',
          paragraphs: [
            'Your Balancing Payment is your final 2026/27 liability after deducting PAYE tax, CIS deductions, and any prior Payments on Account already paid toward 2026/27, due on 31 January 2028.',
            'If your Self Assessment Income Tax plus Class 4 NI exceeds £1,000 (and under 80% was deducted at source), HMRC also collects two 50% advance Payments on Account toward 2027/28 on 31 January 2028 and 31 July 2028.',
          ],
        },
      ],
      faqs: [
        {
          question: 'How to calculate self assessment tax?',
          answer:
            'Total all taxable income (employment, self-employment profit, rental profit, dividends, savings interest, and pensions), subtract allowable expenses or the £1,000 Trading and Property Allowances, and deduct your £12,570 Personal Allowance. Apply 2026/27 Income Tax bands, add 6% / 2% Class 4 NI on self-employment profits and any Student Loan repayments due, then deduct PAYE, CIS, and prior Payments on Account.',
        },
        {
          question: 'How is self assessment tax calculated?',
          answer:
            'HMRC calculates your liability in a strict statutory order: aggregating non-savings, savings, and dividend income, extending your basic-rate band for Gift Aid and Relief at Source pensions, taxing savings and dividends in the upper bands above the £500 Dividend Allowance and Personal Savings Allowance, adding Class 4 NI on trading profit only, and crediting tax already deducted at source.',
        },
        {
          question: 'How to calculate self assessment tax return?',
          answer:
            'Gather your P60, business turnover and expense records, property statements, dividend vouchers, and interest summaries for 6 April 2026 to 5 April 2027. Subtract PAYE/CIS credits and any prior-year Payments on Account from your total Income Tax, Class 4 NI, and Student Loan liability to determine your 31 January 2028 Balancing Payment or overpayment refund.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Self Assessment tax returns', url: 'https://www.gov.uk/self-assessment-tax-returns' },
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
        { label: 'GOV.UK: Self-employed National Insurance rates', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
        { label: 'GOV.UK: Tax on dividends', url: 'https://www.gov.uk/tax-on-dividends' },
        { label: 'GOV.UK: Understand Payments on Account', url: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account' },
        { label: 'GOV.UK: Making Tax Digital for Income Tax', url: 'https://www.gov.uk/guidance/using-making-tax-digital-for-income-tax' },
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
        conclusion: `Estimated Self Assessment bill after estimated PAYE credit is ${formatPenceAsGbp(saEx.estimatedSelfAssessmentDuePence)} (1st Payment on Account: ${formatPenceAsGbp(saEx.suggestedFirstPaymentOnAccountPence)}).`,
      },
    },

    'freelance-tax': {
      id: 'freelance-tax',
      intro:
        'Use this free UK freelance tax calculator for 2026/27 to calculate freelance tax from day rates, hourly rates, or annual turnover after expenses or the £1,000 Trading Allowance, including Class 4 and voluntary Class 2 NI, student loans, and Payments on Account.',
      assumptions: [
        'Uses verified 2026/27 UK (1257L) and Scottish (S1257L) Income Tax bands, £12,570 Personal Allowance (tapered above £100,000), and Class 4 NI (6% / 2%).',
        'Compulsory Class 2 NI is abolished; profits of £7,105+ earn an automatic £0 NI credit, with optional £3.65/week (£189.80/year) voluntary Class 2 below £7,105.',
        'Applies £1,000 Trading Allowance or actual allowable expenses (never both), Relief at Source pension relief, and 2026/27 Student Loan thresholds.',
        'Includes Payments on Account indicator (>£1,000 bill & <80% PAYE), £90,000 VAT and £50,000 MTD checks, plus Limited Company comparison.',
      ],
      methodology:
        'Converts day-rate, hourly-rate, or annual freelance invoices into gross turnover, deducts allowable expenses or the £1,000 Trading Allowance to reach taxable profit, and calculates Income Tax, Class 4/Class 2 NI, Student Loans, and Payments on Account using 2026/27 HMRC rules.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate tax as a freelancer?',
          answer:
            'Start with your taxable trading profit by subtracting allowable business expenses (or the £1,000 Trading Allowance) from your freelance income, then deduct your £12,570 Personal Allowance. Apply 2026/27 Income Tax bands (20% basic, 40% higher, 45% additional in rUK, or Scottish bands), add Class 4 National Insurance at 6% on profits from £12,570 to £50,270 and 2% above, plus optional voluntary Class 2 NI at £3.65/week if profits are under £7,105. Include Student Loan repayments above your plan threshold and check whether two 50% Payments on Account apply if your Income Tax and Class 4 bill exceeds £1,000.',
        },
        {
          question: 'How to calculate tax for freelancers?',
          answer:
            'Working out freelance tax follows three clear steps: calculate taxable profit (annual revenue minus allowable expenses or the £1,000 Trading Allowance), stack it on top of any PAYE salary so your £12,570 Personal Allowance and regional tax bands apply in order, and add 6%/2% Class 4 National Insurance on freelance profit only. Add any Student Loan repayments due via Self Assessment (9% on Plans 1, 2, 4, 5 or 6% Postgraduate above 2026/27 thresholds), deduct Relief at Source pension tax savings, and budget for Payments on Account if your Self Assessment tax and Class 4 NI bill exceeds £1,000.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
        { label: 'GOV.UK: Self-employed National Insurance rates', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
        { label: 'GOV.UK: Student loan repayment thresholds', url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay' },
        { label: 'GOV.UK: Understand Payments on Account', url: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account' },
        { label: 'GOV.UK: Making Tax Digital for Income Tax', url: 'https://www.gov.uk/guidance/using-making-tax-digital-for-income-tax' },
      ],
      workedExample: {
        title: 'Worked Example: £45,000 Freelance Profit (rUK, 2026/27)',
        scenario: 'UK freelancer in England, Wales or NI with £45,000 taxable profit and no PAYE income.',
        rows: [
          { label: 'Taxable freelance profit', value: formatPenceAsGbp(freelanceEx.taxableSelfEmployedProfitPence) },
          { label: 'Income Tax (20% above £12,570)', value: formatPenceAsGbp(freelanceEx.saIncomeTaxDuePence) },
          { label: 'Class 4 NI (6% above £12,570)', value: formatPenceAsGbp(freelanceEx.class4NiPence) },
          { label: 'Take-home freelance profit', value: formatPenceAsGbp(freelanceEx.netSelfEmployedProfitAfterTaxPence) },
        ],
        conclusion: `Total tax and NI is ${formatPenceAsGbp(freelanceEx.estimatedSelfAssessmentDuePence)} (${formatPenceAsGbp(freelanceEx.quarterlySetAsidePence)}/quarter set-aside), leaving ${formatPenceAsGbp(freelanceEx.netSelfEmployedProfitAfterTaxPence)} net profit.`,
      },
    },

    vat: {
      id: 'vat',
      intro:
        'Use our 2026/27 UK online VAT calculator to add VAT to net prices or calculate VAT from gross totals at 20% standard, 5% reduced, 0% zero-rated, or custom rates, plus Flat Rate Scheme, VAT Margin Scheme, and bulk invoice calculations.',
      assumptions: [
        'Uses verified 2026/27 UK VAT rates: 20% standard, 5% reduced, and 0% zero-rated.',
        '2026/27 UK VAT registration threshold is £90,000 rolling 12-month taxable turnover (or expected to exceed £90,000 in the next 30 days), with an £88,000 deregistration limit.',
        'Flat Rate Scheme assumes the £150,000 ex-VAT joining limit, £230,000 inc-VAT leaving limit, 16.5% limited-cost trader rule, and optional 1% first-year discount.',
        'VAT Margin Scheme assesses VAT at rate ÷ (100 + rate) on positive gross profit margins only.',
      ],
      methodology:
        'Adding VAT computes VAT = Net × (rate ÷ 100) and Gross = Net + VAT. Removing VAT computes Net = Gross ÷ (1 + rate ÷ 100) and VAT = Gross − Net, equivalent to the HMRC gross VAT fraction of 1/6 at 20% and 1/21 at 5%.',
      roundingPolicy:
        'All calculations run in integer pence via Decimal.js using half-up rounding to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate VAT?',
          answer:
            'Multiply your net (ex-VAT) price by the decimal rate—0.20 for the 20% standard rate or 0.05 for the 5% reduced rate—and add that VAT figure to the net price. Zero-rated supplies add 0% VAT, so net and gross stay identical. Every figure rounds half-up to the nearest penny (£0.01) under 2026/27 UK HMRC rules.',
        },
        {
          question: 'How to calculate VAT from gross?',
          answer:
            'Divide the VAT-inclusive gross total by 1 plus the decimal rate—1.20 for 20% VAT or 1.05 for 5% VAT—to find the net amount, then subtract net from gross to isolate the VAT. Equivalently, HMRC’s gross VAT fraction gives VAT directly: Gross ÷ 6 for 20% VAT and Gross ÷ 21 for 5% VAT (never divide 5%-inclusive gross by 20).',
        },
        {
          question: 'How do I calculate VAT?',
          answer:
            'Choose whether you want to add VAT to a net quote or remove VAT from a gross receipt, select 20%, 5%, 0%, or a custom percentage, and enter your pound amount. For Flat Rate Scheme businesses (turnover up to £150,000 excl. VAT), switch to Flat Rate mode to apply your sector rate (such as 14.5% for IT consultancy or 16.5% limited cost) against gross sales.',
        },
        {
          question: 'How do I calculate VAT from gross?',
          answer:
            'Use our remove VAT calculator direction above to split any VAT-inclusive invoice accurately without undercharging net revenue. For example, on a £1,200.00 gross bill at 20%, £1,200 ÷ 1.20 = £1,000.00 net and £200.00 VAT (£1,200 ÷ 6); never multiply £1,200 by 0.80, which mistakenly gives £960.00.',
        },
        {
          question: 'How to calculate VAT on gross amount?',
          answer:
            'Apply the exact fraction rate ÷ (100 + rate) directly to the VAT-inclusive gross figure—that is 1/6 of gross at 20% VAT and 1/21 of gross at 5% VAT (for example, £1,050 ÷ 21 = £50.00 VAT and £1,000.00 net). If you sell eligible second-hand goods under the HMRC VAT Margin Scheme, apply 1/6 only to your positive profit margin (selling price minus purchase price).',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: VAT rates', url: 'https://www.gov.uk/vat-rates' },
        {
          label: 'GOV.UK: Rates of VAT on different goods and services',
          url: 'https://www.gov.uk/guidance/rates-of-vat-on-different-goods-and-services',
        },
        { label: 'GOV.UK: Register for VAT', url: 'https://www.gov.uk/register-for-vat' },
        {
          label: 'GOV.UK: VAT Flat Rate Scheme',
          url: 'https://www.gov.uk/vat-flat-rate-scheme',
        },
        { label: 'GOV.UK: VAT Margin Schemes', url: 'https://www.gov.uk/vat-margin-schemes' },
      ],
      workedExample: {
        title: 'Worked Example: Removing 20% VAT from £1,200 Gross',
        scenario: 'VAT-inclusive invoice of £1,200.00 at 20% standard rate.',
        rows: [
          { label: 'Gross total', value: formatPenceAsGbp(vatEx.grossAmountPence) },
          { label: 'Net amount (£1,200 ÷ 1.20)', value: formatPenceAsGbp(vatEx.netAmountPence) },
          { label: 'VAT element (20% = 1/6 gross)', value: formatPenceAsGbp(vatEx.vatAmountPence) },
        ],
        conclusion: `Removing 20% VAT from £1,200.00 leaves ${formatPenceAsGbp(vatEx.netAmountPence)} net and ${formatPenceAsGbp(vatEx.vatAmountPence)} VAT.`,
      },
    },

    'national-insurance': {
      id: 'national-insurance',
      intro:
        'Use our 2026/27 tax and national insurance contributions calculator to calculate Class 1 Employee NI across category letters A–Z, Class 1 Employer NI (15% over £5,000 with the £10,500 Employment Allowance), Self-Employed Class 4 & Class 2 NI, Voluntary Class 3 NI (£18.40/week), and salary sacrifice NI savings.',
      assumptions: [
        'Employee Class 1 applies 8% between £12,570 and £50,270 and 2% above £50,270 under Category A (with B, C, H, J, M, V, and Z supported).',
        'Employer Class 1 applies 15% above the £5,000 Secondary Threshold (£50,270 UST for Categories H, M, V, Z), with optional £10,500 annual Employment Allowance.',
        'Self-employed Class 4 applies 6% (£12,570–£50,270) and 2% above £50,270; compulsory Class 2 is abolished with automatic £0 credit at £7,105+ or optional £3.65/week below.',
        'Voluntary Class 3 NI is £18.40/week (£956.80 for 52 weeks) for 2026/27.',
      ],
      methodology:
        'Employee and Employer Class 1 NI are calculated per pay period (annual, monthly, 2-weekly, or weekly) on pay after contractual salary sacrifice, using exact 2026/27 HMRC thresholds. Self-employed Class 4 and Class 2 NI run on annual taxable profits after allowable expenses or the £1,000 Trading Allowance.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01) using integer-pence Decimal.js arithmetic.',
      extraSections: [],
      faqs: [
        {
          question: 'How is National Insurance calculated?',
          answer:
            'PAYE employees pay Class 1 National Insurance per pay period at 8% on earnings between £12,570 and £50,270 (£1,048–£4,189/month) and 2% above £50,270 under standard Category A. Self-employed sole traders pay Class 4 NI on annual taxable profits at 6% between £12,570 and £50,270 and 2% above.',
        },
        {
          question: 'How do you calculate National Insurance contributions?',
          answer:
            'Select your employment status, pay frequency (weekly, 2-weekly, monthly, or annual), and NI category letter. Subtract the relevant NI-free threshold from gross pay after any salary sacrifice, apply your category band rates, and compare per-period and annualised totals.',
        },
        {
          question: 'How to calculate National Insurance on UK salary and self-employed profits?',
          answer:
            'On a £35,000 PAYE salary under Category A, subtract the £12,570 Primary Threshold (£22,430) and multiply by 8% to get £1,794.40/year (£149.53/month). On £35,000 self-employed profit, subtract £12,570 (£22,430) and multiply by 6% Class 4 NI to get £1,345.80/year.',
        },
        {
          question: 'How to calculate employers National Insurance and use the £10,500 Employment Allowance?',
          answer:
            'Under 2026/27 HMRC rules, employers pay 15% Secondary Class 1 NI on gross employee pay above £5,000/year (£417/month, £96/week) for Category A staff. Eligible employers can offset up to £10,500/year across total payroll, while Categories M (under 21), H (apprentice under 25), and V (veteran year 1) are 0% up to £50,270.',
        },
        {
          question: 'What are the 2026/27 National Insurance thresholds and category letters?',
          answer:
            'Key 2026/27 annual thresholds are £6,708 Lower Earnings Limit, £12,570 Primary Threshold / Class 4 LPL, £5,000 Employer Secondary Threshold, £7,105 Class 2 Small Profits Threshold, and £50,270 Upper Earnings Limit. Category letters adjust rates for over-State-Pension-age staff (C: 0%), deferments (J/Z: 2%), reduced-rate elections (B: 1.85%), and employer reliefs (H/M/V).',
        },
        {
          question: 'What is the difference between Class 1, Class 2, Class 3, and Class 4 National Insurance?',
          answer:
            'Class 1 is paid by PAYE employees and their employers via payroll. Class 4 is profit-based NI for self-employed workers, compulsory Class 2 is abolished (with automatic £0 credit at £7,105+ or £3.65/week voluntary below), and Class 3 (£18.40/week) lets individuals fill voluntary State Pension gaps.',
        },
        {
          question: 'Can salary sacrifice reduce Employee and Employer National Insurance?',
          answer:
            'Yes. Because contractual salary sacrifice reduces gross contractual pay before NI is assessed, employees save 8% (or 2% above £50,270) Class 1 NI while employers save 15% Secondary NI on the sacrificed amount, provided pay remains at or above the April 2026 £12.71/hour National Living Wage.',
        },
      ],
      officialSources: [
        {
          label: 'GOV.UK: Work out an employee’s National Insurance contributions',
          url: 'https://www.gov.uk/guidance/work-out-an-employees-national-insurance-contributions',
        },
        {
          label: 'GOV.UK: National Insurance rates and letters',
          url: 'https://www.gov.uk/national-insurance-rates-letters',
        },
        {
          label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
          url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
        },
        {
          label: 'GOV.UK: Self-employed National Insurance rates',
          url: 'https://www.gov.uk/self-employed-national-insurance-rates',
        },
        {
          label: 'GOV.UK: Voluntary National Insurance contributions',
          url: 'https://www.gov.uk/voluntary-national-insurance-contributions',
        },
      ],
      workedExample: {
        title: 'Worked Example: £35,000 Employee Class 1 NI (Category A)',
        scenario: 'Annual PAYE salary of £35,000, Category A, 2026/27 tax year.',
        rows: [
          { label: 'Gross annual salary', value: formatPenceAsGbp(35_000_00) },
          { label: 'NI-free Primary Threshold', value: formatPenceAsGbp(12_570_00) },
          { label: 'Earnings in 8% band (£35,000 − £12,570)', value: formatPenceAsGbp(niEx.mainBandPence) },
          { label: 'Annual Class 1 Employee NI due', value: formatPenceAsGbp(niEx.periodNiPence) },
          { label: 'Monthly Class 1 Employee NI', value: formatPenceAsGbp(niEx.monthlyEquivalentNiPence) },
        ],
        conclusion: `Annual employee Class 1 NI on £35,000 is ${formatPenceAsGbp(niEx.periodNiPence)} (${formatPenceAsGbp(niEx.monthlyEquivalentNiPence)}/month).`,
      },
    },

    'employer-ni': {
      id: 'employer-ni',
      intro:
        'Use our 2026/27 UK employers NI calculator to calculate Secondary Class 1 Employer National Insurance at 15% above the £5,000 Secondary Threshold across single employees or multi-staff teams, apply the £10,500 Employment Allowance with sole-director checks, compare Employee NI, and include the 0.5% Apprenticeship Levy above £3m.',
      assumptions: [
        '2026/27 Secondary Class 1 Employer NI rate is 15% on all earnings above the £5,000/year (£417/month, £96/week, £192/fortnight) Secondary Threshold with no Upper Earnings Limit cap on Categories A, B, C, and J.',
        'Categories M (under 21), H (apprentice under 25), V (veteran Year 1), and Z (under 21 deferred) pay 0% Employer NI up to the £50,270/year (£4,189/month, £967/week) Upper Secondary Threshold and 15% above.',
        'Eligible UK employers can offset up to £10,500/year across total payroll via the Employment Allowance (single-director limited companies with no other staff paid over £5,000 are excluded).',
        'Apprenticeship Levy adds 0.5% on annual UK pay bills above £3,000,000 (applying the statutory £15,000 annual allowance).',
      ],
      methodology:
        'Evaluates gross pay minus contractual salary sacrifice against the applicable period or director annual Secondary Threshold (£5,000) or Upper Secondary Threshold (£50,270 for H/M/V/Z), multiplies chargeable earnings by 15%, sums across headcount, offsets up to £10,500 Employment Allowance if eligible, and adds optional 0.5% Apprenticeship Levy above £3,000,000.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01) using Decimal.js integer-pence arithmetic.',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate employers NI?',
          answer:
            'For standard Category A employees in 2026/27, take gross pay minus any contractual salary sacrifice, subtract the £5,000 annual Secondary Threshold (£417/month or £96/week), and multiply the remainder by 15%. Sum this across all staff and subtract up to £10,500/year if your business qualifies for the Employment Allowance.',
        },
        {
          question: 'How do I calculate employers NI contributions?',
          answer:
            'Enter each employee or role group into our employer NI contributions calculator above, select the pay frequency and HMRC NI category letter (A–Z), tick whether the Employment Allowance (£10,500) applies, and optionally include salary sacrifice or the 0.5% Apprenticeship Levy on annual pay bills above £3,000,000.',
        },
        {
          question: 'How is employers NI calculated?',
          answer:
            'UK Employer Secondary Class 1 NI is calculated per employee per pay period (or annually for company directors) with no upper cap: standard categories pay 15% on everything above £5,000/year, while under-21s (M/Z), apprentices under 25 (H), and Year 1 veterans (V) pay 0% up to £50,270 and 15% above.',
        },
        {
          question: 'How to calculate employer NI?',
          answer:
            'For example, on one Category A employee earning £35,000/year in 2026/27, subtract £5,000 to get £30,000 chargeable pay and multiply by 15% for £4,500.00/year (£375.00/month). Across 5 employees on £30,000 each, total Employer NI is £18,750.00 before deducting the £10,500.00 Employment Allowance, leaving £8,250.00 payable to HMRC.',
        },
      ],
      officialSources: [
        {
          label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
          url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
        },
        {
          label: 'GOV.UK: National Insurance rates and letters',
          url: 'https://www.gov.uk/national-insurance-rates-letters',
        },
        {
          label: 'GOV.UK: Claiming Employment Allowance',
          url: 'https://www.gov.uk/claim-employment-allowance',
        },
        {
          label: 'GOV.UK: National Insurance for company directors',
          url: 'https://www.gov.uk/employee-directors',
        },
        {
          label: 'GOV.UK: Pay Apprenticeship Levy',
          url: 'https://www.gov.uk/guidance/pay-apprenticeship-levy',
        },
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
        'Use our 2026/27 UK employer cost calculator to calculate the total cost to employ one person or an entire workforce, combining gross salary, 15% Employer Class 1 NI, £10,500 Employment Allowance, 3% workplace pension contributions (£6,240–£50,270 qualifying earnings), 15% Class 1A benefits, overheads, and the 0.5% Apprenticeship Levy without double counting.',
      assumptions: [
        'Employer Class 1 Secondary NI is 15% above £5,000/year (£96/week, £417/month) for standard categories A, B, C, and J, with 0% up to £50,270 for under-21s (M/Z), apprentices under 25 (H), and Year 1 veterans (V).',
        'Auto-enrolment minimum pension applies 3% employer and 5% employee (8% total) on qualifying earnings (£6,240–£50,270/year; £10,000 trigger), or custom % on total gross salary.',
        'Eligible employers may offset up to £10,500/year of Class 1 Employer NI via Employment Allowance (single-director companies with no other staff paid over £5,000 are excluded).',
        'Taxable Benefits in Kind incur 15% Class 1A Employer NI; optional Apprenticeship Levy adds 0.5% on annual NI-able payroll above £3,000,000.',
      ],
      methodology:
        'Total Cost = Contractual Gross Salary & Bonuses + Net Employer Class 1 NI (after £10,500 Employment Allowance if eligible) + 15% Class 1A NI on Taxable Benefits + Employer Pension Contribution + Taxable Benefits + Non-NI Overheads + Apprenticeship Levy (0.5% > £3m). Pension salary sacrifice reduces NI-able pay before Employer NI without double counting sacrificed pay.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01) using integer-pence Decimal.js arithmetic.',
      extraSections: [],
      faqs: [
        {
          question: 'How much do I cost my employer calculator?',
          answer:
            'Enter your gross salary to see your full employer package: base salary plus 15% Employer NI above £5,000, at least 3% employer workplace pension on qualifying earnings (£6,240–£50,270), and any benefits or overheads. On a £30,000 salary in 2026/27 with minimum pension and no Employment Allowance, you cost £34,462.80/year (£2,871.90/month)—roughly 14.9% above gross salary.',
        },
        {
          question: 'How much does it cost to employ someone calculator?',
          answer:
            'In 2026/27, employing a full-time UK worker costs gross pay plus 15% Employer Class 1 NI above £5,000, minimum 3% employer pension on qualifying earnings (£6,240–£50,270), 15% Class 1A NI on taxable benefits in kind, and any equipment or training overheads—minus up to £10,500/year Employment Allowance if eligible (and adding 0.5% Apprenticeship Levy on payrolls over £3m).',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027', url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027' },
        { label: 'GOV.UK: Workplace pensions employer contributions', url: 'https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay' },
        { label: 'GOV.UK: Claiming Employment Allowance', url: 'https://www.gov.uk/claim-employment-allowance' },
        { label: 'GOV.UK: Pay Apprenticeship Levy', url: 'https://www.gov.uk/guidance/pay-apprenticeship-levy' },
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

    ir35: {
      id: 'ir35',
      intro:
        'Use our 2026/27 UK IR35 take home pay calculator to compare Inside IR35 umbrella or deemed PAYE earnings against Outside IR35 Limited Company salary and dividends side by side, including the exact Inside IR35 day-rate uplift needed to match Outside IR35 net pay.',
      assumptions: [
        'Uses verified 2026/27 UK and Scottish Income Tax bands, £12,570 Personal Allowance (tapered £1 per £2 above £100,000), and 8% / 2% Class 1 Employee National Insurance.',
        'Applies 15% Employer Class 1 National Insurance above £5,000/year to Inside IR35 assignment pots (plus optional umbrella margin and 0.5% Apprenticeship Levy).',
        'Models Outside IR35 Limited Company extraction via director salary (default £12,570), 19%/25% Corporation Tax with Marginal Relief, and 10.75% / 35.75% / 39.35% dividend tax above the £500 Dividend Allowance.',
        'Assumes 100% distribution of post-tax company profit in Outside IR35 mode and excludes personal reliefs outside standard 1257L / S1257L coding.',
      ],
      methodology:
        'Inside IR35 subtracts umbrella margin (or the 5% flat allowance for small-client Chapter 8 contracts) and salary-sacrifice pension from contract revenue, solves Deemed Gross Salary + 15% Employer NI (+ optional 0.5% Levy) <= assignment pot, then applies PAYE Income Tax, 8%/2% Employee NI, and Student Loans. Outside IR35 deducts allowable company expenses and employer pension contributions, applies Corporation Tax, and taxes director salary plus dividends.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01) using integer-pence Decimal.js arithmetic.',
      extraSections: [],
      faqs: [
        {
          question: 'How is inside IR35 take home pay calculated?',
          answer:
            'Under Off-Payroll Working rules, your contract assignment rate must cover the umbrella margin, any salary-sacrifice pension, 15% Employer National Insurance above £5,000, and optional 0.5% Apprenticeship Levy before arriving at your gross taxable PAYE salary. Standard Income Tax (20%/40%/45% in rUK or Scottish bands), 8%/2% Employee NI, and Student Loans are then deducted at source.',
        },
        {
          question: 'What is the difference between inside and outside IR35 take home pay?',
          answer:
            'Outside IR35 contractors operating via a Limited Company can deduct legitimate business expenses, pay an optimal £12,570 director salary, pay 19%–25% Corporation Tax on profits, and extract dividends taxed at 10.75% / 35.75% / 39.35% above the £500 allowance without paying 15% Employer NI or 8%/2% Employee NI on dividends.',
        },
        {
          question: 'How much extra day rate do you need inside IR35?',
          answer: `On a £500/day contract (230 days = £115,000/year) in England, Wales or NI for 2026/27, Outside IR35 yields ${formatPenceAsGbp(ir35Ex.outside.netTakeHomeAnnualPence)} net compared with ${formatPenceAsGbp(ir35Ex.inside.netTakeHomeAnnualPence)} Inside IR35 — meaning you would need around ${formatPenceAsGbp(ir35Ex.equivalentInsideDayRatePence)}/day Inside IR35 to take home the same net cash.`,
        },
      ],
      officialSources: [
        {
          label: 'GOV.UK: Understanding off-payroll working (IR35)',
          url: 'https://www.gov.uk/guidance/understanding-off-payroll-working-ir35',
        },
        {
          label: 'GOV.UK: Check Employment Status for Tax (CEST)',
          url: 'https://www.gov.uk/guidance/check-employment-status-for-tax',
        },
        {
          label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
          url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
        },
        {
          label: 'GOV.UK: Tax on dividends',
          url: 'https://www.gov.uk/tax-on-dividends',
        },
      ],
      workedExample: {
        title: 'Worked Example: £500/day Contract (5 days/wk, 46 wks = £115,000)',
        scenario: 'England/Wales/NI contractor comparing Umbrella Inside IR35 (£25/wk margin) vs Outside IR35 Ltd (£2,500 expenses, £12,570 salary).',
        rows: [
          { label: 'Gross contract revenue', value: formatPenceAsGbp(ir35Ex.grossContractIncomePence) },
          { label: 'Inside IR35 net take-home', value: formatPenceAsGbp(ir35Ex.inside.netTakeHomeAnnualPence) },
          { label: 'Outside IR35 net take-home', value: formatPenceAsGbp(ir35Ex.outside.netTakeHomeAnnualPence) },
          { label: 'Equivalent Inside IR35 day rate', value: `${formatPenceAsGbp(ir35Ex.equivalentInsideDayRatePence)}/day` },
        ],
        conclusion: `Outside IR35 retains ${formatPenceAsGbp(ir35Ex.outsideAdvantageAnnualPence)} more per year (${formatPenceAsGbp(ir35Ex.outsideAdvantageMonthlyPence)}/month) at £500/day.`,
      },
    },
  };
}
