import type { CalculatorContentSpec } from '@/components/calculators/CalculatorPageLayout';
import { calculateAnnualLeave } from '@/lib/calculations/annualLeave';
import { calculateEmployeePayroll } from '@/lib/calculations/payrollEngine';
import { calculatePensionDrawdown } from '@/lib/calculations/pensionDrawdown';
import {
  calculateStatutoryMaternityPay,
  calculateStatutoryRedundancy,
  calculateStatutorySickPay,
} from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp } from '@/lib/formatting/money';

export function buildPensionAndEmploymentContent(): Record<string, CalculatorContentSpec> {
  const ssBaseline = calculateEmployeePayroll({
    annualGrossSalaryPence: 55_000_00,
    region: 'rUK',
    pensionMethod: 'none',
  });
  const ssPension = calculateEmployeePayroll({
    annualGrossSalaryPence: 55_000_00,
    region: 'rUK',
    pensionMethod: 'salary-sacrifice',
    employeePensionPercent: 8,
  });

  const wpEx = calculateEmployeePayroll({
    annualGrossSalaryPence: 35_000_00,
    region: 'rUK',
    pensionMethod: 'relief-at-source',
    pensionBasis: 'qualifying-earnings',
    employeePensionPercent: 5,
    employerPensionPercent: 3,
  });

  const ptrBase = calculateEmployeePayroll({
    annualGrossSalaryPence: 60_000_00,
    region: 'rUK',
    pensionMethod: 'none',
  });
  const ptrRas = calculateEmployeePayroll({
    annualGrossSalaryPence: 60_000_00,
    region: 'rUK',
    pensionMethod: 'relief-at-source',
    employeePensionFixedAnnualPence: 5_000_00,
  });

  const pdEx = calculatePensionDrawdown({
    startingPotPence: 250_000_00,
    takeTaxFreeLumpSum25Percent: true,
    annualWithdrawalGrossPence: 15_000_00,
    annualGrowthPercent: 4.5,
    annualFeePercent: 0.5,
    annualInflationPercent: 2.0,
    projectionYears: 25,
    region: 'rUK',
  });

  const alEx = calculateAnnualLeave({ basis: 'days', daysPerWeek: 3 });
  const sspEx = calculateStatutorySickPay({
    averageWeeklyEarningsPence: 450_00,
    qualifyingDaysPerWeek: 5,
    sickDaysInPeriod: 5,
  });
  const smpEx = calculateStatutoryMaternityPay({
    averageWeeklyEarningsPence: 550_00,
    weeksOfMaternityLeave: 39,
    continuousService26WeeksByQualifyingWeek: true,
  });
  const redEx = calculateStatutoryRedundancy({
    ageAtDismissal: 44,
    completeYearsOfService: 8,
    grossWeeklyPayPence: 680_00,
  });
  const nhsEx = calculateEmployeePayroll({
    annualGrossSalaryPence: 32_073_00,
    region: 'rUK',
    pensionMethod: 'net-pay',
    employeePensionPercent: 8.3,
  });

  return {
    'salary-sacrifice': {
      id: 'salary-sacrifice',
      intro:
        'Calculate UK salary sacrifice savings for both workplace pensions and electric vehicle (EV) car schemes in 2026/27, including Income Tax, Class 1 NI, Employer NI, and 4% EV Benefit-in-Kind tax.',
      assumptions: [
        '2026/27 zero-emission EV Benefit-in-Kind rate is 4% of P11D list price.',
        'Flags when sacrifice brings post-sacrifice salary close to National Living Wage limits.',
        'Pension and EV car schemes are modelled as separate scenarios.',
      ],
      methodology:
        'Deducts the sacrificed amount from contractual gross salary before Income Tax, Employee Class 1 NI, and Employer NI are calculated. For EV car schemes, adds 4% of P11D price back into taxable income for Income Tax.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate salary sacrifice pension contributions?',
          answer:
            'Multiply your gross salary by the sacrifice percentage and subtract it from contractual pay before running PAYE Income Tax and Class 1 NI. Because gross pay drops, a higher-rate taxpayer saves 40% Income Tax plus 2% NI (42% total in rUK).',
        },
        {
          question: 'How does an EV salary sacrifice car scheme work for tax in 2026/27?',
          answer:
            'The monthly EV lease cost is taken from gross salary, saving Income Tax and Employee NI, while you pay Income Tax on the 2026/27 4% Benefit-in-Kind value of the vehicle’s P11D list price.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Salary sacrifice for employers', url: 'https://www.gov.uk/guidance/salary-sacrifice-and-the-effects-on-paye' },
        { label: 'GOV.UK: Company car Benefit-in-Kind', url: 'https://www.gov.uk/expenses-and-benefits-company-cars' },
      ],
      workedExample: {
        title: 'Worked Example: £55,000 Salary with 8% Pension Salary Sacrifice (rUK)',
        scenario: '£55,000 gross salary, 8% (£4,400) pension salary sacrifice.',
        rows: [
          { label: 'Sacrificed gross into pension', value: formatPenceAsGbp(ssPension.salarySacrificeTotalPence) },
          { label: 'Income Tax saved', value: formatPenceAsGbp(ssBaseline.incomeTaxAnnualPence - ssPension.incomeTaxAnnualPence) },
          { label: 'Employee NI saved', value: formatPenceAsGbp(ssBaseline.employeeNiAnnualPence - ssPension.employeeNiAnnualPence) },
          { label: 'Actual take-home reduction', value: formatPenceAsGbp(ssBaseline.netTakeHomeAnnualPence - ssPension.netTakeHomeAnnualPence) },
        ],
        conclusion: `Putting £4,400 into your pension reduces net take-home pay by only ${formatPenceAsGbp(ssBaseline.netTakeHomeAnnualPence - ssPension.netTakeHomeAnnualPence)}.`,
      },
    },

    'workplace-pension': {
      id: 'workplace-pension',
      intro:
        'Calculate employee, tax-relief, and employer UK workplace pension contributions for 2026/27 on either auto-enrolment qualifying earnings (£6,240–£50,270) or total gross salary.',
      assumptions: [
        '2026/27 auto-enrolment qualifying earnings band remains £6,240 to £50,270 per year.',
        'Statutory minimum total contribution is 8% (at least 3% employer).',
      ],
      methodology:
        'Computes pensionable pay on either total salary or the slice between £6,240 and £50,270, then splits employee Relief at Source net payment (80%) and basic-rate government relief (20%) alongside employer contributions.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How is my workplace pension calculated?',
          answer:
            'Under statutory auto-enrolment, contributions are usually calculated on qualifying earnings between £6,240 and £50,270 rather than total salary—unless your employer chooses to calculate percentages on full basic pay.',
        },
        {
          question: 'What is the minimum UK workplace pension contribution in 2026/27?',
          answer:
            'Statutory auto-enrolment requires a minimum total contribution of 8% of qualifying earnings, including at least 3% from the employer and 5% from the employee (4% net pay plus 1% basic-rate tax relief under Relief at Source).',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Workplace pensions', url: 'https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay' },
      ],
      workedExample: {
        title: 'Worked Example: £35,000 Salary on Qualifying Earnings (5% / 3%)',
        scenario: 'Qualifying earnings (£35,000 − £6,240 = £28,760), 5% employee gross + 3% employer.',
        rows: [
          { label: 'Employee net out-of-pocket', value: formatPenceAsGbp(wpEx.employeePensionNetOutOfPocketPence) },
          { label: 'Basic-rate 20% tax relief', value: formatPenceAsGbp(wpEx.employeePensionTaxReliefAtSourcePence) },
          { label: 'Employer contribution (3%)', value: formatPenceAsGbp(wpEx.employerPensionContributionPence) },
          { label: 'Total added to pension pot', value: formatPenceAsGbp(wpEx.totalPensionPotContributionPence) },
        ],
        conclusion: `Combined annual pension savings equal ${formatPenceAsGbp(wpEx.totalPensionPotContributionPence)}.`,
      },
    },

    'pension-tax-relief': {
      id: 'pension-tax-relief',
      intro:
        'Compare HMRC tax relief on pension contributions across Relief at Source, Net Pay arrangements, and Salary Sacrifice for basic, higher, additional, and Scottish tax bands.',
      assumptions: [
        'Standard Annual Allowance is £60,000 for 2026/27 (personal relief capped at 100% of relevant UK earnings).',
        'Higher-rate and Scottish Intermediate/Higher taxpayers using Relief at Source must claim extra relief above 20% from HMRC.',
      ],
      methodology:
        'Runs your salary and gross contribution independently through Relief at Source (20% added to pot + basic-rate band extension), Net Pay (deducted pre-tax), and Salary Sacrifice (deducted pre-tax and pre-NI).',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate tax relief on pension contributions?',
          answer:
            'Under Relief at Source, you pay 80% of the gross contribution and your provider adds 20%; higher-rate taxpayers reclaim an extra 20% through HMRC. Under Net Pay, full marginal relief happens automatically on your payslip.',
        },
        {
          question: 'What is the UK pension Annual Allowance for 2026/27?',
          answer:
            'The standard Annual Allowance is £60,000 across personal and employer contributions, though personal tax-relievable contributions cannot exceed 100% of your relevant UK earnings (or £3,600 gross if you have low or no earnings).',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Tax on your private pension contributions', url: 'https://www.gov.uk/tax-on-your-private-pension-contributions' },
      ],
      workedExample: {
        title: 'Worked Example: £5,000 Gross Contribution on £60,000 rUK Salary',
        scenario: 'Higher-rate taxpayer (£60,000) contributing £5,000 gross via Relief at Source.',
        rows: [
          { label: 'Net payment to provider (80%)', value: formatPenceAsGbp(ptrRas.employeePensionNetOutOfPocketPence) },
          { label: 'Basic-rate relief added by provider', value: formatPenceAsGbp(ptrRas.employeePensionTaxReliefAtSourcePence) },
          { label: 'Higher-rate tax saved via HMRC', value: formatPenceAsGbp(ptrBase.incomeTaxAnnualPence - ptrRas.incomeTaxAnnualPence) },
        ],
        conclusion: `Total Income Tax relief on the £5,000 gross contribution equals ${formatPenceAsGbp(ptrRas.employeePensionTaxReliefAtSourcePence + (ptrBase.incomeTaxAnnualPence - ptrRas.incomeTaxAnnualPence))} (40%).`,
      },
    },

    'pension-drawdown': {
      id: 'pension-drawdown',
      intro:
        'Model illustrative UK pension drawdown pot longevity, 25% tax-free lump sum (capped at the £268,275 Lump Sum Allowance), annual fees, inflation-linked or 4%-rule withdrawals, GOV.UK Capped Drawdown GAD limits, and 2026/27 Income Tax.',
      assumptions: [
        'Strictly illustrative projection; real investment returns vary and are never guaranteed.',
        '25% tax-free lump sum (PCLS) is capped at the 2026/27 £268,275 Lump Sum Allowance unless protected.',
        'Minimum pension age is currently 55, rising to 57 from 6 April 2028.',
        'Applies 2026/27 rUK or Scottish Income Tax bands and optional £12,547.60/yr New State Pension.',
      ],
      methodology:
        'Each year applies investment growth to opening balance, deducts percentage charges, computes gross withdrawal (inflation-linked, fixed, or % of pot), calculates marginal 2026/27 Income Tax above other income, and reports both nominal and real-terms figures. Capped Drawdown mode computes Basis Amount = (Designated Fund ÷ £1,000) × GOV.UK GAD rate (1 Sep 2025 tables) with a 150% ceiling.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01) at each annual step.',
      extraSections: [],
      faqs: [
        {
          question: 'Which pension drawdown calculator?',
          answer:
            'Use a free UK pension drawdown calculator built for 2026/27 HMRC rules that enforces the £268,275 Lump Sum Allowance cap on 25% tax-free cash, deducts annual platform fees, shows both nominal and inflation-adjusted real-terms income, factors in your £12,547.60/yr New State Pension alongside England/Wales/NI or Scottish Income Tax bands, and supports GOV.UK 1 September 2025 GAD Basis Amount checks for capped drawdown.',
        },
        {
          question: 'Is pension drawdown taxed as income in the UK?',
          answer:
            'Normally up to 25% of your pension pot is tax-free up to the £268,275 Lump Sum Allowance, while flexi-access or capped drawdown withdrawals from the remaining pot are taxed as marginal Income Tax (with zero National Insurance) alongside any State Pension or other taxable earnings.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Personal pensions and drawdown', url: 'https://www.gov.uk/personal-pensions-your-rights' },
        { label: 'GOV.UK: Drawdown pension tables (effective 1 September 2025)', url: 'https://www.gov.uk/government/publications/drawdown-pension-tables' },
        { label: 'MoneyHelper: Flexi-access drawdown guidance', url: 'https://www.moneyhelper.org.uk/en/pensions-and-retirement/taking-your-pension/flexi-access-drawdown' },
      ],
      workedExample: {
        title: 'Worked Example: £250,000 Pot, £15,000/yr Initial Drawdown (25 Years)',
        scenario: '25% tax-free lump sum taken, 4.5% growth, 0.5% fee, 2% inflation, rUK.',
        rows: [
          { label: '25% tax-free lump sum', value: formatPenceAsGbp(pdEx.taxFreeLumpSumPence) },
          { label: 'Initial drawdown pot', value: formatPenceAsGbp(pdEx.initialDrawdownPotPence) },
          { label: 'Total gross withdrawn (25 yrs)', value: formatPenceAsGbp(pdEx.totalGrossWithdrawnPence) },
          { label: 'Projected balance at Year 25', value: formatPenceAsGbp(pdEx.finalRemainingBalancePence) },
        ],
        conclusion:
          pdEx.yearsBeforeDepletion !== null
            ? `Under those illustrative assumptions (8% initial drawdown rate on the £187,500 drawdown pot), the fund depletes in Year ${pdEx.yearsBeforeDepletion} with ${formatPenceAsGbp(pdEx.totalGrossWithdrawnPence)} withdrawn gross.`
            : `Under those illustrative assumptions, the pot sustains 25 years of inflation-linked withdrawals with ${formatPenceAsGbp(pdEx.finalRemainingBalancePence)} remaining.`,
      },
    },

    'annual-leave': {
      id: 'annual-leave',
      intro:
        'Calculate UK statutory and contractual holiday entitlement in days or hours for full-time staff, part-time schedules, irregular-hours workers (12.07%), NHS Agenda for Change tiers, and mid-year joiners or leavers.',
      assumptions: [
        'Statutory minimum entitlement is 5.6 weeks per year, capped at 28 days for 5+ days/week.',
        'Irregular-hours and part-year accrual uses the 12.07% statutory multiplier (capped at 5.6 FT weeks).',
        'Default bank holidays reflect UK nations: 8 in England & Wales, 9 in Scotland, and 10 in Northern Ireland.',
        'Regulation 13A allows up to 1.6 weeks (8 days for a 5-day full-time worker) of additional statutory leave to carry over by written agreement.',
      ],
      methodology:
        'Multiplies weekly days or hours by 5.6 (capping statutory full-time calculations at 28 days), supports NHS Agenda for Change (27/29/33 days + 8 bank holidays) or custom allowances, applies exact calendar-day leave-year pro-rating, and tracks carried-over, already-taken, and final holiday pay balances.',
      roundingPolicy: 'Preserved to 2 decimal places with rounded-up half-day reference; employers cannot round statutory leave down.',
      extraSections: [],
      faqs: [
        {
          question: 'How is annual leave calculated in the UK?',
          answer:
            'Multiply the number of days or hours you work each week by 5.6. Full-time staff working 5 or more days receive the statutory cap of 28 days, while part-time staff receive a pro-rata fraction and irregular-hours workers accrue 12.07% of hours worked.',
        },
        {
          question: 'How to calculate holiday entitlement when leaving a job?',
          answer:
            'Multiply your full-year holiday entitlement by the proportion of the leave year you were employed, then subtract any holiday days you have already taken. Positive unused balances must be paid in your final payslip.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Holiday entitlement rights', url: 'https://www.gov.uk/holiday-entitlement-rights' },
        { label: 'GOV.UK: Calculating holiday entitlement for workers', url: 'https://www.gov.uk/calculate-your-holiday-entitlement' },
        { label: 'NHS Employers: Agenda for Change Annual Leave (Section 13)', url: 'https://www.nhsemployers.org/publications/tchandbook' },
        { label: 'ACAS: Checking holiday entitlement & carry-over', url: 'https://www.acas.org.uk/checking-holiday-entitlement' },
      ],
      workedExample: {
        title: 'Worked Example: Part-Time Employee Working 3 Days/Week',
        scenario: '3 days/week across a full leave year.',
        rows: [
          { label: 'Formula', value: '3 days × 5.6 weeks' },
          { label: 'Full-time statutory cap (5+ days)', value: '28 days' },
          { label: 'Statutory annual leave (3 days/wk)', value: `${alEx.proRataEntitlement} days` },
        ],
        conclusion: `A 3-day/week part-time worker receives ${alEx.proRataEntitlement} statutory days per year.`,
      },
    },

    'statutory-sick-pay': {
      id: 'statutory-sick-pay',
      intro:
        'Check UK Statutory Sick Pay (SSP) under 2026/27 rules effective 6 April 2026: payable from day 1 with no Lower Earnings Limit, at £123.25/week or 80% of earnings.',
      assumptions: [
        'Reflects Employment Rights Act 2025 reforms effective 6 April 2026 (0 waiting days, Lower Earnings Limit removed).',
        'Weekly SSP equals the lower of £123.25 or 80% of Average Weekly Earnings (AWE).',
        'Maximum entitlement is 28 weeks across a single absence or linked spells separated by 8 weeks or less.',
        'Employers cannot reclaim SSP from HMRC or offset it via Employment Allowance.',
      ],
      methodology:
        'Derives AWE (directly, over 8 weeks, or from annual salary), computes min(£123.25, 80% × AWE) for the weekly rate, divides by qualifying days per week for daily SSP, enforces the 28-week linked-spell cap, and multiplies by payable sick days.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How is Statutory Sick Pay calculated from April 2026?',
          answer:
            'From 6 April 2026, eligible employees receive SSP from the first day of sickness with no minimum earnings threshold. The weekly rate is 80% of average weekly earnings or £123.25 per week, whichever is lower.',
        },
        {
          question: 'How long can you receive Statutory Sick Pay in the UK?',
          answer:
            'Eligible employees can receive Statutory Sick Pay for up to 28 weeks per period of sickness (or linked periods within 8 weeks). Employers may also provide higher contractual sick pay under your employment contract.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Statutory Sick Pay (SSP)', url: 'https://www.gov.uk/statutory-sick-pay' },
        { label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027', url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027' },
        { label: 'GOV.UK: Manually calculate your employee’s SSP', url: 'https://www.gov.uk/guidance/statutory-sick-pay-manually-calculate-your-employees-payments' },
        { label: 'ACAS: Statutory Sick Pay (SSP) guidance', url: 'https://www.acas.org.uk/checking-sick-pay/statutory-sick-pay-ssp' },
      ],
      workedExample: {
        title: 'Worked Example: 5 Sick Days on £450/Week Earnings',
        scenario: 'AWE £450/week, 5 qualifying days/week, 5 sick days.',
        rows: [
          { label: 'Waiting days (post-April 2026)', value: '0 days' },
          { label: 'Weekly SSP rate', value: formatPenceAsGbp(sspEx.weeklySspPence) },
          { label: 'Total SSP payable', value: formatPenceAsGbp(sspEx.totalSspPayablePence) },
        ],
        conclusion: `Payable SSP for the 5-day absence is ${formatPenceAsGbp(sspEx.totalSspPayablePence)}.`,
      },
    },

    'maternity-pay': {
      id: 'maternity-pay',
      intro:
        'Estimate UK Statutory Maternity Pay (SMP) for 2026/27 across the first 6 weeks at 90% of earnings and up to 33 weeks at £194.32/week (or 90% if lower), plus your Qualifying Week timeline.',
      assumptions: [
        'Requires 26 weeks continuous employment with the same employer into the Qualifying Week (15th week before baby is due).',
        'Average Weekly Earnings (AWE) must be at least £129.00/week (2026/27 Lower Earnings Limit).',
        'Statutory Maternity Leave lasts up to 52 weeks (up to 39 paid SMP weeks plus 13 unpaid weeks).',
        'Calculates statutory minimums; contractual Occupational Maternity Pay (OMP) schemes may pay more.',
      ],
      methodology:
        'Derives AWE from weekly pay, 8-week gross total (÷ 8), monthly salary (× 12 ÷ 52), or annual salary (÷ 52). Weeks 1–6 pay 90% of AWE (uncapped); weeks 7–39 pay the lower of £194.32/week or 90% of AWE.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How to calculate maternity pay?',
          answer:
            'First work out your Average Weekly Earnings (AWE) across the 8 weeks up to your Qualifying Week (15th week before your baby is due). If you earn at least £129.00/week and have 26 weeks’ continuous service, take 90% of AWE for weeks 1–6, then the lower of £194.32/week or 90% of AWE for weeks 7–39.',
        },
        {
          question: 'How is maternity pay calculated?',
          answer:
            'UK Statutory Maternity Pay is calculated in two phases over up to 39 paid weeks: 90% of gross average weekly earnings for the first 6 weeks, followed by £194.32 per week (or 90% of earnings if lower) for up to 33 weeks. SMP is subject to PAYE Income Tax and National Insurance.',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Statutory Maternity Pay and Leave', url: 'https://www.gov.uk/maternity-pay-leave/pay' },
        { label: 'GOV.UK: Manually calculate employee SMP', url: 'https://www.gov.uk/guidance/statutory-maternity-pay-manually-calculate-your-employees-payments' },
        { label: 'GOV.UK: Maternity Allowance overview', url: 'https://www.gov.uk/maternity-allowance' },
        { label: 'ACAS: Managing maternity leave and pay', url: 'https://www.acas.org.uk/your-maternity-leave-pay-and-other-rights' },
      ],
      workedExample: {
        title: 'Worked Example: 39 Weeks SMP on £550/Week Earnings',
        scenario: '£550 AWE, 26+ weeks service, full 39 paid weeks.',
        rows: [
          { label: 'Weeks 1–6 (90% = £495/wk)', value: formatPenceAsGbp(smpEx.firstSixWeeksTotalPence) },
          { label: 'Weeks 7–39 (£194.32/wk)', value: formatPenceAsGbp(smpEx.remainingWeeksTotalPence) },
          { label: 'Total gross SMP', value: formatPenceAsGbp(smpEx.totalGrossSmpPence) },
        ],
        conclusion: `Total gross 39-week SMP equals ${formatPenceAsGbp(smpEx.totalGrossSmpPence)}.`,
      },
    },

    redundancy: {
      id: 'redundancy',
      intro:
        'Use our 2026/27 UK redundancy calculator to calculate statutory redundancy pay from your age, complete years of service (up to 20 years), and 12-week average gross weekly pay capped at £751/week in Great Britain (£22,530 maximum) or £783/week in Northern Ireland (£23,490 maximum).',
      assumptions: [
        'Requires at least 2 complete years of continuous employment; periods of statutory maternity, paternity, adoption, and sick leave count towards continuous service.',
        '2026/27 statutory weekly pay cap is £751/week in England, Wales & Scotland (£22,530 maximum payout) and £783/week in Northern Ireland (£23,490 maximum payout).',
        'Uses 12-week average gross pay before notice and counts at most your 20 most recent complete years of service.',
        'Statutory and genuine redundancy compensation is tax-free up to £30,000; Payment in Lieu of Notice (PILON) and accrued unused holiday pay are taxed normally.',
      ],
      methodology:
        'Evaluates each complete year of continuous service backwards from your redundancy age (capped at 20 years): 0.5 week’s pay under age 22, 1.0 week’s pay aged 22–40, and 1.5 weeks’ pay aged 41+, multiplied by 12-week average weekly pay capped at £751 (GB) or £783 (NI).',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01) using integer-pence Decimal.js arithmetic.',
      extraSections: [],
      faqs: [
        {
          question: 'How much is a redundancy payment?',
          answer:
            'In 2026/27, statutory redundancy pay depends on your age, continuous service (capped at 20 years), and 12-week average gross weekly pay capped at £751 in Great Britain or £783 in Northern Ireland. The maximum statutory payout is £22,530 in GB (£23,490 in NI) for employees with 20 qualifying years aged 41 or over throughout.',
        },
        {
          question: 'How much redundancy will I get?',
          answer:
            'Once you have at least 2 complete years of continuous service, you receive 0.5 week’s capped pay per year under age 22, 1 week’s pay per year aged 22 to 40, and 1.5 weeks’ pay per year aged 41 or older. For example, at age 45 with 12 years’ service on £800/week in GB (capped at £751), you receive 8 years × 1 × £751 plus 4 years × 1.5 × £751 = £10,514.00 tax-free.',
        },
        {
          question: 'How does redundancy pay work?',
          answer:
            'Statutory redundancy pay compensates eligible employees with 2+ complete years of service whose role is genuinely no longer needed. Employers may also offer enhanced contractual or voluntary redundancy packages above the statutory floor, and the first £30,000 of genuine redundancy compensation is free from Income Tax and National Insurance.',
        },
        {
          question: 'How is redundancy calculated?',
          answer:
            'Take your average gross weekly pay over the 12 complete weeks before redundancy notice (including regular guaranteed overtime or contractual commission) and cap it at £751/week (GB) or £783/week (NI). Work backwards through up to 20 complete years of service from your dismissal age, multiplying each year by 0.5 (under 22), 1.0 (22–40), or 1.5 (41+).',
        },
      ],
      officialSources: [
        { label: 'GOV.UK: Calculate your statutory redundancy pay', url: 'https://www.gov.uk/calculate-your-redundancy-pay' },
        { label: 'GOV.UK: Statutory redundancy pay rights', url: 'https://www.gov.uk/redundancy-your-rights/redundancy-pay' },
        { label: 'ACAS: Your rights during redundancy', url: 'https://www.acas.org.uk/redundancy-rights' },
      ],
      workedExample: {
        title: 'Worked Example: Age 44 with 8 Complete Years on £680/Week',
        scenario: 'Age 44 at dismissal (3 yrs aged 41+, 5 yrs aged 22–40), £680/wk pay.',
        rows: [
          { label: 'Years at 1.5x (age 41+)', value: `${redEx.years41Plus} yrs` },
          { label: 'Years at 1.0x (age 22–40)', value: `${redEx.years22To40} yrs` },
          { label: 'Total multiplier', value: `${redEx.totalMultiplierWeeks} weeks` },
          { label: 'Statutory redundancy pay', value: formatPenceAsGbp(redEx.statutoryRedundancyPayPence) },
        ],
        conclusion: `Tax-free statutory redundancy entitlement is ${formatPenceAsGbp(redEx.statutoryRedundancyPayPence)}.`,
      },
    },

    'nhs-salary': {
      id: 'nhs-salary',
      intro:
        'Estimate 2026/27 NHS Agenda for Change take-home pay in England using verified 1 April 2026 pay points and official NHSBSA pension contribution tiers.',
      assumptions: [
        'Uses verified 2026/27 England AfC entry, Band 5–7 intermediate, and top pay points.',
        'Applies verified 1 April 2026 NHS Pension England tiers (5.2%–12.5%) via Net Pay.',
        'Unverified Bands 8c/8d/9 intermediate steps and HCAS / London weighting caps are excluded—use custom salary if applicable.',
      ],
      methodology:
        'Matches pensionable salary to the NHSBSA 2026/27 actual-pay tier, deducts NHS pension via Net Pay before rUK Income Tax, and calculates Class 1 Employee NI and student loans.',
      roundingPolicy: 'Rounded half-up to the nearest penny (£0.01).',
      extraSections: [],
      faqs: [
        {
          question: 'How is NHS take home pay calculated in 2026/27?',
          answer:
            'NHS staff in England receive the 2026/27 Agenda for Change pay scale effective 1 April 2026. NHS Pension contributions (5.2% to 12.5% based on actual pensionable pay) are deducted before Income Tax under Net Pay, while Class 1 NI applies to full gross pay.',
        },
        {
          question: 'Does this NHS calculator include London weighting (HCAS) or Scotland AfC?',
          answer:
            'Not automatically. Only verified England Agenda for Change pay points and NHSBSA England pension tiers are pre-loaded. If you receive High Cost Area Supplement or work under Scotland, Wales, or Northern Ireland NHS scales, select custom salary to enter your exact total.',
        },
      ],
      officialSources: [
        { label: 'NHS Employers: Agenda for Change pay circulars', url: 'https://www.nhsemployers.org/articles/pay-and-conditions-circulars' },
        { label: 'NHSBSA: NHS Pension member contribution tiers', url: 'https://www.nhsbsa.nhs.uk/member-hub/cost-being-scheme' },
      ],
      workedExample: {
        title: 'Worked Example: NHS Band 5 Entry (£32,073) with 8.3% NHS Pension',
        scenario: 'England Band 5 Entry (£32,073), 8.3% NHS Pension tier, tax code 1257L.',
        rows: [
          { label: 'Gross annual salary', value: formatPenceAsGbp(nhsEx.annual.grossPence) },
          { label: 'NHS Pension (8.3% Net Pay)', value: `-${formatPenceAsGbp(nhsEx.employeePensionNetOutOfPocketPence)}` },
          { label: 'Income Tax', value: `-${formatPenceAsGbp(nhsEx.incomeTaxAnnualPence)}` },
          { label: 'Employee NI', value: `-${formatPenceAsGbp(nhsEx.employeeNiAnnualPence)}` },
          { label: 'Monthly net take-home pay', value: formatPenceAsGbp(nhsEx.monthly.netTakeHomePence) },
        ],
        conclusion: `Monthly take-home pay is estimated at ${formatPenceAsGbp(nhsEx.monthly.netTakeHomePence)}.`,
      },
    },
  };
}
