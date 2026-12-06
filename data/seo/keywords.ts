export interface PageKeywordSpec {
  id: string;
  url: `/${string}`;
  pageType: 'home' | 'directory' | 'category' | 'calculator' | 'blog-hub' | 'legal';
  primaryKeyword: string;
  secondaryKeywords: string[];
  supportingKeywords: string[];
  questionKeywords: string[];
  seoTitle: string;
  metaDescription: string;
  h1: string;
  notes?: string;
}

export const KEYWORD_MAP: Record<string, PageKeywordSpec> = {
  home: {
    id: 'home',
    url: '/',
    pageType: 'home',
    primaryKeyword: 'uk salary tax and employment calculators',
    secondaryKeywords: ['my work calculators', 'uk payroll and tax calculators 2026/27'],
    supportingKeywords: [
      'uk take home pay calculator',
      'uk self employed tax calculator',
      'uk employment calculators',
      'uk pension calculators',
    ],
    questionKeywords: [
      'how to calculate uk take home pay and tax for 2026/27',
    ],
    seoTitle: 'My Work Calculators – Free UK Salary, Tax & Employment Calculators',
    metaDescription:
      'Free UK salary, Income Tax, National Insurance, self-employed, pension, and statutory employment calculators built for the 2026/27 tax year.',
    h1: 'Free UK Salary, Tax & Employment Calculators',
  },
  directory: {
    id: 'directory',
    url: '/calculators/',
    pageType: 'directory',
    primaryKeyword: 'uk work calculators directory',
    secondaryKeywords: ['all uk salary and tax calculators'],
    supportingKeywords: [
      'uk pay calculators',
      'uk tax tools 2026/27',
      'uk hr and payroll calculators',
    ],
    questionKeywords: ['which uk tax or salary calculator do i need'],
    seoTitle: 'All UK Salary, Tax & Employment Calculators | My Work Calculators',
    metaDescription:
      'Browse and search all 2026/27 UK calculators for take-home pay, self-employed tax, National Insurance, pensions, annual leave, and statutory pay.',
    h1: 'All UK Salary, Tax & Employment Calculators',
  },
  'salary-pay-calculators': {
    id: 'salary-pay-calculators',
    url: '/salary-pay-calculators/',
    pageType: 'category',
    primaryKeyword: 'uk salary and pay calculators',
    secondaryKeywords: ['uk wage and pay after tax calculators'],
    supportingKeywords: [
      'take home pay calculator uk',
      'hourly wage calculator uk',
      'part time salary calculator',
      'overtime pay calculator',
    ],
    questionKeywords: ['how is uk salary and take-home pay calculated'],
    seoTitle: 'UK Salary & Pay Calculators (2026/27) | My Work Calculators',
    metaDescription:
      'Calculate UK take-home pay, hourly wages, pro-rata part-time salaries, overtime pay, and student loan deductions for 2026/27.',
    h1: 'UK Salary & Pay Calculators',
  },
  'tax-calculators': {
    id: 'tax-calculators',
    url: '/tax-calculators/',
    pageType: 'category',
    primaryKeyword: 'uk tax and national insurance calculators',
    secondaryKeywords: ['uk income tax and vat calculators'],
    supportingKeywords: [
      'self employed tax calculator uk',
      'national insurance calculator',
      'employers ni calculator',
      'online vat calculator',
    ],
    questionKeywords: ['how are uk income tax and national insurance calculated'],
    seoTitle: 'UK Tax & National Insurance Calculators (2026/27) | My Work Calculators',
    metaDescription:
      'Free UK calculators for Self Assessment, sole trader tax, Class 1 and Class 4 National Insurance, Employer NI, employment costs, and VAT.',
    h1: 'UK Tax & National Insurance Calculators',
  },
  'pension-calculators': {
    id: 'pension-calculators',
    url: '/pension-calculators/',
    pageType: 'category',
    primaryKeyword: 'uk pension calculators',
    secondaryKeywords: ['uk workplace pension and tax relief calculators'],
    supportingKeywords: [
      'salary sacrifice calculator',
      'workplace pension calculator',
      'pension tax relief calculator',
      'pension drawdown calculator uk',
    ],
    questionKeywords: ['how do uk pension contributions and tax relief work'],
    seoTitle: 'UK Pension & Salary Sacrifice Calculators (2026/27) | My Work Calculators',
    metaDescription:
      'Estimate workplace pension contributions, salary sacrifice pension and EV savings, HMRC tax relief, and illustrative pension drawdown.',
    h1: 'UK Pension Calculators',
  },
  'employment-calculators': {
    id: 'employment-calculators',
    url: '/employment-calculators/',
    pageType: 'category',
    primaryKeyword: 'uk employment and statutory pay calculators',
    secondaryKeywords: ['uk hr and statutory entitlement calculators'],
    supportingKeywords: [
      'annual leave calculator uk',
      'statutory sick pay calculator',
      'maternity pay calculator uk',
      'redundancy calculator uk',
    ],
    questionKeywords: ['how are uk statutory employment entitlements calculated'],
    seoTitle: 'UK Employment & Statutory Pay Calculators (2026/27) | My Work Calculators',
    metaDescription:
      'Calculate UK holiday entitlement, Statutory Sick Pay (SSP), Statutory Maternity Pay (SMP), and statutory redundancy pay for 2026/27.',
    h1: 'UK Employment & Statutory Pay Calculators',
  },
  'self-employment-calculators': {
    id: 'self-employment-calculators',
    url: '/self-employment-calculators/',
    pageType: 'category',
    primaryKeyword: 'uk self employment tax calculators',
    secondaryKeywords: ['sole trader and self assessment calculators uk'],
    supportingKeywords: [
      'self employed tax calculator',
      'sole trader tax calculator',
      'self assessment tax calculator',
      'self employed ni calculator',
    ],
    questionKeywords: ['how much tax does a uk sole trader or freelancer pay'],
    seoTitle: 'UK Self-Employment & Sole Trader Tax Calculators | My Work Calculators',
    metaDescription:
      'Tools for UK sole traders, freelancers, and self-employed workers to estimate Income Tax, Class 4 NI, and Self Assessment bills.',
    h1: 'UK Self-Employment Calculators',
  },

  // 1. Take Home Pay Calculator
  'take-home-pay': {
    id: 'take-home-pay',
    url: '/take-home-pay-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'take home pay calculator uk',
    secondaryKeywords: ['pay after tax calculator'],
    supportingKeywords: [
      'salary calculator uk take home pay',
      'uk take home pay calculator',
      'calculate take home pay',
      'monthly take home pay calculator',
      'take home pay calculator for teachers',
      'calculate pay after tax',
      'after tax pay calculator',
      'calculate take home pay after taxes',
      'uk pay after tax calculator',
    ],
    questionKeywords: [
      'how to calculate take home pay',
      'how do i calculate take home pay',
      'how to calculate pay after taxes',
      'how can i calculate my take home pay after taxes',
    ],
    seoTitle: 'Take Home Pay Calculator UK 2026/27 | Pay After Tax Tool',
    metaDescription:
      'Free take home pay calculator UK 2026/27. Calculate take home pay with our pay after tax calculator: Income Tax, NI, pensions and student loans—try it free.',
    h1: 'Take Home Pay Calculator UK (2026/27)',
    notes: 'Includes dedicated Teachers Pension Scheme worked section rather than a separate URL.',
  },

  // 2. Hourly Wage Calculator
  'hourly-wage': {
    id: 'hourly-wage',
    url: '/hourly-wage-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'hourly wage calculator',
    secondaryKeywords: ['hourly wage calculator uk'],
    supportingKeywords: [
      'hours and wage calculator',
      'wage calculator hourly',
      'wage per hour calculator',
    ],
    questionKeywords: [
      'how do you calculate hourly wage from annual salary',
      'how to calculate annual salary to hourly wage',
      'how to calculate hourly wage from yearly salary',
      'how to calculate your hourly wage from salary',
    ],
    seoTitle: 'Hourly Wage Calculator UK 2026/27 | Hours & Wage Calculator',
    metaDescription:
      'Free hourly wage calculator UK for 2026/27. Use our hours and wage calculator to convert hourly pay or salary into gross and net take-home pay after tax & NI.',
    h1: 'Hourly Wage Calculator UK (2026/27)',
    notes: 'Two-directional hourly <-> annual conversion with 2026/27 PAYE/self-employed net pay, NMW compliance, and strict 4-question FAQ matching supplied question keywords.',
  },

  // 3. Salary to Hourly Rate Calculator
  'salary-to-hourly-rate': {
    id: 'salary-to-hourly-rate',
    url: '/salary-to-hourly-rate-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'salary to hourly rate calculator uk',
    secondaryKeywords: ['rate per hour to salary calculator'],
    supportingKeywords: ['rate per hour to salary calculator'],
    questionKeywords: [
      'how to calculate hourly rate from an annual salary',
      'how to calculate hourly rate from salary',
      'how do you calculate a salary to an hourly rate',
    ],
    seoTitle: 'Salary to Hourly Rate Calculator UK 2026/27 | Gross & Net',
    metaDescription:
      'Free salary to hourly rate calculator UK (2026/27). Find gross and net hourly pay after tax, NI and loans, or use our rate per hour to salary calculator.',
    h1: 'Salary to Hourly Rate Calculator UK (2026/27)',
    notes: 'Differentiated from #2 by calculation direction (annual -> hourly), paid vs worked weeks, and full 2026/27 PAYE/self-employed net hourly breakdown.',
  },

  // 4. Part-Time Salary Calculator
  'part-time-salary': {
    id: 'part-time-salary',
    url: '/part-time-salary-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'part time salary calculator',
    secondaryKeywords: ['part time salary calculator uk'],
    supportingKeywords: [
      'part time work salary calculator',
      'calculate part time salary',
      'salary calculator part time',
      'calculate part time salary uk',
    ],
    questionKeywords: ['how to calculate part time salary'],
    seoTitle: 'Part Time Salary Calculator UK 2026/27 | Pro Rata Salary',
    metaDescription:
      'Calculate part time salary UK after tax, NI & student loans with our free 2026/27 part time salary calculator. Pro rata pay, FTE & holiday entitlement.',
    h1: 'Part Time Salary Calculator UK (2026/27)',
  },

  // 5. Overtime Pay Calculator
  'overtime-pay': {
    id: 'overtime-pay',
    url: '/overtime-pay-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'overtime pay calculator',
    secondaryKeywords: ['overtime pay calculator uk'],
    supportingKeywords: [
      'overtime holiday pay calculator uk',
      'overtime pay calculator with taxes',
      'overtime pay rate calculator',
      'overtime pay tax calculator',
      'pay overtime calculator',
    ],
    questionKeywords: [
      'how do you calculate overtime pay',
      'how do i calculate overtime pay',
    ],
    seoTitle: 'Overtime Pay Calculator UK 2026/27 | Rate & Tax Impact',
    metaDescription:
      'Free UK 2026/27 overtime pay calculator with taxes, NI & student loans. Use our overtime pay rate calculator for holiday accrual & minimum wage checks.',
    h1: 'Overtime Pay Calculator UK (2026/27)',
  },

  // 6. Student Loan Repayment Calculator
  'student-loan-repayment': {
    id: 'student-loan-repayment',
    url: '/student-loan-repayment-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'student loan repayment calculator',
    secondaryKeywords: ['student loan repayment calculator uk'],
    supportingKeywords: [
      'student loan calculator repayment calculator',
      'calculate repayment student loan',
    ],
    questionKeywords: [
      'how is student loan repayment calculated',
      'how are student loan repayments calculated',
    ],
    seoTitle: 'Student Loan Repayment Calculator UK (2026/27) | Plans 1, 2, 4, 5 & PG',
    metaDescription:
      'Calculate UK student loan repayments for 2026/27 across Plan 1, Plan 2, Plan 4, Plan 5, and Postgraduate Loans.',
    h1: 'UK Student Loan Repayment Calculator',
  },

  // 7. Self-Employed Tax Calculator
  'self-employed-tax': {
    id: 'self-employed-tax',
    url: '/self-employed-tax-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'self employed tax calculator',
    secondaryKeywords: [
      'self employed tax calculator uk',
      'employed and self employed tax calculator',
      'tax calculator for self employed',
    ],
    supportingKeywords: [
      'self employment tax calculator',
      'self-employed tax calculator',
      'tax calculator self employed',
    ],
    questionKeywords: [
      'how to calculate self employment tax',
      'how do i calculate self employment tax',
      'how do you calculate self employment tax',
    ],
    seoTitle: 'Self Employed Tax Calculator UK 2026/27 | Tax & NI Guide',
    metaDescription:
      'Use our free self employed tax calculator UK for 2026/27. Tax calculator for self employed workers estimating Income Tax, Class 4 NI, loans and take-home pay.',
    h1: 'Self Employed Tax Calculator UK 2026/27',
    notes: 'Covers UK Income Tax, Class 4 NI, student loans, and employed + self-employed calculations without targeting sole trader or freelancer calculator keywords.',
  },

  // 8. Sole Trader Tax Calculator
  'sole-trader-tax': {
    id: 'sole-trader-tax',
    url: '/sole-trader-tax-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'sole trader tax calculator',
    secondaryKeywords: ['sole trader tax calculator uk'],
    supportingKeywords: [
      'sole trader tax uk calculator',
      'tax calculator sole trader',
      'calculate sole trader tax',
      'ltd company vs sole trader tax calculator',
      'sole trader income tax calculator',
    ],
    questionKeywords: [
      'how much tax will i pay sole trader calculator',
      'how to calculate sole trader tax',
      'how to calculate tax as a sole trader',
    ],
    seoTitle: 'Sole Trader Tax Calculator UK 2026/27 | Tax & Ltd Guide',
    metaDescription:
      'Free sole trader tax calculator UK for 2026/27. Calculate sole trader tax, Class 4 NI, student loans, and ltd company vs sole trader tax calculator results.',
    h1: 'Sole Trader Tax Calculator UK 2026/27',
    notes: 'Covers UK sole trader turnover, allowable expenses, £1,000 Trading Allowance, Income Tax, Class 4/Class 2 NI, Student Loans, VAT/MTD checks, and Ltd company comparison.',
  },

  // 9. Self Assessment Tax Calculator
  'self-assessment-tax': {
    id: 'self-assessment-tax',
    url: '/self-assessment-tax-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'self assessment tax calculator',
    secondaryKeywords: ['self assessment tax return calculator'],
    supportingKeywords: [
      'self assessment tax calculator uk',
      'calculate self assessment tax',
      'tax calculator self assessment',
      'self assessment tax calculation',
      'self assessment tax calculation uk',
    ],
    questionKeywords: [
      'how to calculate self assessment tax',
      'how is self assessment tax calculated',
      'how to calculate self assessment tax return',
    ],
    seoTitle: 'Self Assessment Tax Calculator UK 2026/27 | Return Guide',
    metaDescription:
      'Free self assessment tax calculator UK for 2026/27. Use our self assessment tax return calculator to calculate self assessment tax, NI and Payments on Account.',
    h1: 'Self Assessment Tax Calculator UK 2026/27',
    notes: 'Covers PAYE, P11D, CIS, Self-Employment (£1k Trading Allowance), Property (£1k Property Allowance), Dividends (£500), Savings, Gift Aid, Pensions, Balancing Payment & Payments on Account.',
  },

  // 9b. Freelance Tax Calculator
  'freelance-tax': {
    id: 'freelance-tax',
    url: '/freelance-tax-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'freelance tax calculator',
    secondaryKeywords: [],
    supportingKeywords: [
      'freelance tax calculator uk',
      'tax calculator freelance uk',
      'calculate freelance tax',
    ],
    questionKeywords: [
      'how to calculate tax as a freelancer',
      'how to calculate tax for freelancers',
    ],
    seoTitle: 'Freelance Tax Calculator UK 2026/27 | My Work Calculators',
    metaDescription:
      'Free freelance tax calculator UK for 2026/27. Calculate freelance tax, Income Tax, Class 4 NI, student loans and net pay via our tax calculator freelance UK.',
    h1: 'Freelance Tax Calculator 2026/27',
    notes: 'Canonical page for freelance tax calculator covering day-rate/hourly/turnover modes, £1,000 Trading Allowance, PAYE side income, Student Loans, Class 4/2 NI, Payments on Account, VAT/MTD, and Ltd comparison.',
  },

  // 9c. IR35 Take Home Pay Calculator
  ir35: {
    id: 'ir35',
    url: '/ir35-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'ir35 take home pay calculator',
    secondaryKeywords: ['ir35 calculator uk', 'inside vs outside ir35 calculator'],
    supportingKeywords: [
      'inside ir35 take home pay calculator',
      'outside ir35 take home pay calculator',
      'umbrella vs ltd ir35 calculator',
      'ir35 day rate calculator 2026/27',
    ],
    questionKeywords: [
      'how is inside ir35 take home pay calculated',
      'what is the difference between inside and outside ir35 take home pay',
      'how much extra day rate do you need inside ir35',
    ],
    seoTitle: 'IR35 Take Home Pay Calculator UK 2026/27 | Inside vs Outside IR35',
    metaDescription:
      'Free UK IR35 take home pay calculator for 2026/27. Compare Inside IR35 umbrella PAYE (15% Employer NI) vs Outside IR35 Ltd salary and dividends plus equivalent day rate.',
    h1: 'IR35 Take Home Pay Calculator UK (2026/27)',
    notes:
      'Compares 2026/27 Inside IR35 (Off-Payroll Umbrella PAYE with 15% Employer NI + optional 0.5% Apprenticeship Levy, or Small Client 5% allowance) against Outside IR35 Ltd Company (19%/25% Corp Tax + 10.75%/35.75%/39.35% dividend tax) and computes the exact Inside IR35 equivalent day rate.',
  },

  // 10. VAT Calculator
  vat: {
    id: 'vat',
    url: '/vat-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'online vat calculator',
    secondaryKeywords: ['vat calculator 2026', 'remove vat calculator'],
    supportingKeywords: [
      'vat calculator remove vat',
      'calculate vat from gross',
    ],
    questionKeywords: [
      'how to calculate vat',
      'how to calculate vat from gross',
      'how do i calculate vat',
      'how do i calculate vat from gross',
      'how to calculate vat on gross amount',
    ],
    seoTitle: 'Online VAT Calculator UK 2026/27 | Add or Remove VAT',
    metaDescription:
      'Free online VAT calculator UK 2026/27. Calculate VAT from gross or net at 20%, 5% or 0%, use our remove VAT calculator, plus Flat Rate & Margin Schemes.',
    h1: 'Online VAT Calculator UK (2026/27)',
    notes:
      'Full UK VAT calculator covering Add/Remove VAT (20%, 5%, 0%, custom %), VAT fractions (1/6 & 1/21), £90,000 registration / £88,000 deregistration thresholds, Flat Rate Scheme (£150k/£230k), VAT Margin Scheme, and bulk multi-item lines.',
  },

  // 11. National Insurance Calculator
  'national-insurance': {
    id: 'national-insurance',
    url: '/national-insurance-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'tax and national insurance contributions calculator',
    secondaryKeywords: ['employee national insurance calculator'],
    supportingKeywords: [
      'employer national insurance calculator',
      'calculate national insurance',
      'calculate employers national insurance',
      'calculating national insurance',
    ],
    questionKeywords: [
      'how do you calculate national insurance contributions',
      'how is national insurance calculated',
      'how to calculate national insurance',
      'how to calculate employers national insurance',
    ],
    seoTitle: 'Tax and National Insurance Contributions Calculator 2026/27',
    metaDescription:
      'Free 2026/27 tax and national insurance contributions calculator for UK Class 1 employee, employer (15% over £5,000), Class 4, Class 2 and Class 3 NI.',
    h1: 'Tax and National Insurance Contributions Calculator (2026/27)',
    notes:
      'Dedicated UK NI calculator covering Class 1 Employee (Cat A–Z), Class 1 Employer (15% / £10,500 Employment Allowance), Class 4/2 Self-Employed, Voluntary Class 3 (£18.40/wk), and Salary Sacrifice NI savings.',
  },

  // 12. Employer NI Calculator
  'employer-ni': {
    id: 'employer-ni',
    url: '/employer-ni-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'employers ni calculator',
    secondaryKeywords: ['employer ni calculator'],
    supportingKeywords: [
      'calculate employers ni',
      'ni employer calculator',
      'employer ni contributions calculator',
    ],
    questionKeywords: [
      'how to calculate employers ni',
      'how do i calculate employers ni contributions',
      'how is employers ni calculated',
      'how to calculate employer ni',
    ],
    seoTitle: 'Employers NI Calculator UK 2026/27 | 15% Class 1 & Allowance',
    metaDescription:
      'Free UK employers NI calculator for 2026/27. Calculate employers NI at 15% above £5,000, apply the £10,500 Employment Allowance, and check category reliefs.',
    h1: 'Employers NI Calculator UK (2026/27)',
    notes:
      'Comprehensive 2026/27 UK Employer Class 1 NI calculator supporting multi-staff teams, all 8 NI categories (A–Z), company director annualised NI, sole-director Employment Allowance checks, salary sacrifice savings, and Apprenticeship Levy.',
  },

  // 13. Employment Cost Calculator
  'employment-cost': {
    id: 'employment-cost',
    url: '/employment-cost-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'employer cost calculator',
    secondaryKeywords: ['employment cost calculator uk'],
    supportingKeywords: [
      'cost of employment calculator',
      'cost to employer calculator',
      'employment cost calculator',
      'cost to employer calculator uk',
      'employer cost calculator uk',
    ],
    questionKeywords: [
      'how much do i cost my employer calculator',
      'how much does it cost to employ someone calculator',
    ],
    seoTitle: 'Employer Cost Calculator UK 2026/27 | True Cost to Employ',
    metaDescription:
      'Free employer cost calculator UK 2026/27. Work out total cost to employer including gross salary, 15% NI, 3% pension, £10,500 allowance & levy.',
    h1: 'Employer Cost Calculator UK (2026/27)',
    notes:
      'Full 2026/27 UK Employer Cost calculator covering gross pay, bonuses, 15% Employer NI (£5,000 ST), £10,500 Employment Allowance, 3%/5% auto-enrolment pensions, salary sacrifice, 15% Class 1A benefits, overheads, and 0.5% Apprenticeship Levy.',
  },

  // 14. Salary Sacrifice Calculator
  'salary-sacrifice': {
    id: 'salary-sacrifice',
    url: '/salary-sacrifice-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'salary sacrifice calculator',
    secondaryKeywords: ['salary sacrifice pension calculator'],
    supportingKeywords: [
      'pension salary sacrifice calculator',
      'salary sacrifice car scheme calculator',
      'calculate salary sacrifice',
      'salary sacrifice calculator pension',
      'ev salary sacrifice calculator',
      'salary sacrifice calculator car',
    ],
    questionKeywords: [
      'how to calculate salary sacrifice',
      'how to calculate salary sacrifice pension contributions',
    ],
    seoTitle: 'Salary Sacrifice Calculator UK (2026/27) | Pension & EV Car Scheme',
    metaDescription:
      'Compare UK salary sacrifice pension and EV car scheme scenarios, showing Income Tax, National Insurance, and BIK tax impact.',
    h1: 'Salary Sacrifice Calculator UK',
  },

  // 15. Workplace Pension Calculator
  'workplace-pension': {
    id: 'workplace-pension',
    url: '/workplace-pension-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'workplace pension calculator',
    secondaryKeywords: ['workplace pension calculator uk'],
    supportingKeywords: [
      'workplace pension contribution calculator',
      'calculate workplace pension',
      'pension calculator workplace',
    ],
    questionKeywords: [
      'how is my workplace pension calculated',
      'how are workplace pension contributions calculated',
      'how is the workplace pension calculated',
    ],
    seoTitle: 'Workplace Pension Calculator UK (2026/27) | Auto-Enrolment',
    metaDescription:
      'Calculate employee and employer UK workplace pension contributions using qualifying earnings bands or total salary for 2026/27.',
    h1: 'Workplace Pension Calculator UK',
  },

  // 16. Pension Tax Relief Calculator
  'pension-tax-relief': {
    id: 'pension-tax-relief',
    url: '/pension-tax-relief-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'pension tax relief calculator',
    secondaryKeywords: ['pension tax relief calculator hmrc'],
    supportingKeywords: [
      'calculate tax relief on pension',
      'salary sacrifice pension tax relief calculator',
      'tax relief on pension contributions calculator',
    ],
    questionKeywords: [
      'how much tax relief on pension contributions calculator',
      'how to calculate tax relief on pension contributions',
    ],
    seoTitle: 'Pension Tax Relief Calculator UK (2026/27) | Relief at Source vs Net Pay',
    metaDescription:
      'Calculate HMRC pension tax relief for 2026/27 and compare Relief at Source, Net Pay, and Salary Sacrifice tax savings.',
    h1: 'Pension Tax Relief Calculator UK',
  },

  // 17. Pension Drawdown Calculator
  'pension-drawdown': {
    id: 'pension-drawdown',
    url: '/pension-drawdown-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'pension drawdown calculator',
    secondaryKeywords: ['pension drawdown calculator uk'],
    supportingKeywords: [
      'pension income drawdown calculator',
      'free pension drawdown calculator',
      'uk pension drawdown calculator',
    ],
    questionKeywords: ['which pension drawdown calculator'],
    seoTitle: 'Pension Drawdown Calculator UK 2026/27 | Free Income Tool',
    metaDescription:
      'Free UK pension drawdown calculator for 2026/27. Estimate pension income drawdown, 25% tax-free cash (£268,275 cap), Income Tax, pot longevity & GAD limits.',
    h1: 'Pension Drawdown Calculator UK (2026/27)',
    notes:
      'Dedicated UK pension drawdown calculator covering Flexi-Access projections (inflation-linked, fixed, 4% rule), £268,275 LSA cap, 2026/27 rUK/Scottish Income Tax, 2026/27 State Pension (£12,547.60/yr), and GOV.UK 1 September 2025 Capped Drawdown GAD Basis Amount limits.',
  },

  // 18. Annual Leave Calculator
  'annual-leave': {
    id: 'annual-leave',
    url: '/annual-leave-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'annual leave calculator',
    secondaryKeywords: ['holiday entitlement calculator'],
    supportingKeywords: [
      'annual leave calculator uk',
      'calculate annual leave',
      'annual leave entitlement calculator',
      'calculating annual leave',
      'calculate holiday entitlement',
      'holiday entitlement calculator uk',
      'calculate holiday entitlement based on hours worked',
      'holiday entitlement when leaving a job calculator',
    ],
    questionKeywords: [
      'how is annual leave calculated',
      'how to calculate annual leave',
      'how to calculate annual leave entitlement',
      'how do you calculate annual leave',
      'how to calculate pro rata annual leave',
      'how to calculate holiday entitlement',
      'how do you calculate holiday entitlement',
    ],
    seoTitle: 'Annual Leave Calculator UK 2026/27 | Holiday Entitlement',
    metaDescription:
      'Free UK annual leave calculator 2026/27. Holiday entitlement calculator for 5.6 weeks, 28 days, pro-rata part-time, 12.07% accrual, bank holidays & leavers.',
    h1: 'Annual Leave Calculator UK (2026/27)',
    notes:
      'Covers 5.6 weeks (28-day statutory cap), pro-rata days and contracted hours, 12.07% irregular-hours accrual, UK regional bank holidays (8 E&W, 9 Scotland, 10 NI), NHS Agenda for Change tiers (27/29/33 + 8 bank holidays), Regulation 13A 1.6-week carry-over, mid-year joiners/leavers, and holiday pay valuation.',
  },

  // 19. Statutory Sick Pay Calculator
  'statutory-sick-pay': {
    id: 'statutory-sick-pay',
    url: '/statutory-sick-pay-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'sick pay calculator',
    secondaryKeywords: ['statutory sick pay calculator'],
    supportingKeywords: [
      'calculating statutory sick pay',
      'calculate statutory sick pay',
      'sick pay calculator uk',
    ],
    questionKeywords: [
      'how is statutory sick pay calculated',
      'how to calculate statutory sick pay',
    ],
    seoTitle: 'Sick Pay Calculator UK 2026/27 | Statutory Sick Pay',
    metaDescription:
      'Free UK sick pay calculator for 2026/27. Statutory sick pay calculator to calculate statutory sick pay: £123.25/wk or 80% AWE, Day-1 pay, up to 28 weeks.',
    h1: 'Statutory Sick Pay (SSP) & Sick Pay Calculator UK 2026/27',
    notes:
      'Reflects 6 April 2026 Employment Rights Act reforms: Day-1 SSP entitlement (0 waiting days), Lower Earnings Limit abolished, weekly SSP set to lower of £123.25 or 80% of AWE, up to 28 weeks across 8-week linked spells, and clear note that employers cannot reclaim SSP via HMRC/Employment Allowance.',
  },

  // 20. Maternity Pay Calculator
  'maternity-pay': {
    id: 'maternity-pay',
    url: '/maternity-pay-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'maternity pay calculator',
    secondaryKeywords: ['statutory maternity pay calculator'],
    supportingKeywords: [
      'calculator for maternity pay',
      'maternity pay calculator uk',
      'calculate maternity pay',
    ],
    questionKeywords: [
      'how to calculate maternity pay',
      'how is maternity pay calculated',
    ],
    seoTitle: 'Maternity Pay Calculator UK 2026/27 | My Work Calculators',
    metaDescription:
      'Free maternity pay calculator UK for 2026/27. Use our statutory maternity pay calculator to calculate maternity pay: 90% first 6 weeks, £194.32/wk & £129 LEL.',
    h1: 'Maternity Pay Calculator UK (2026/27)',
    notes:
      'Reflects verified 2026/27 UK SMP rules: Weeks 1–6 at 90% AWE, Weeks 7–39 at lower of £194.32/week or 90% AWE, £129.00/week Lower Earnings Limit, 26-week continuous service rule into the Qualifying Week (15th week before EWC), up to 52 weeks leave (39 paid + 13 unpaid), and Maternity Allowance guidance.',
  },

  // 21. Redundancy Calculator
  'redundancy': {
    id: 'redundancy',
    url: '/redundancy-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'redundancy calculator',
    secondaryKeywords: ['redundancy pay calculator'],
    supportingKeywords: [
      'redundancy calculator uk',
      'calculate redundancy pay',
      'estimated redundancy payment',
    ],
    questionKeywords: [
      'how much is a redundancy payment',
      'how much redundancy will i get',
      'how does redundancy pay work',
      'how is redundancy calculated',
    ],
    seoTitle: 'Redundancy Calculator UK 2026/27 | Statutory Pay Guide',
    metaDescription:
      'Free UK redundancy calculator for 2026/27. Use our redundancy pay calculator to estimate statutory payout with £751 weekly cap and £22,530 maximum limit.',
    h1: 'Redundancy Calculator UK (2026/27)',
    notes:
      'Verified 2026/27 UK statutory redundancy rules: GB £751/week cap (£22,530 max) and NI £783/week cap (£23,490 max), 0.5x/1.0x/1.5x age multipliers, 2-year eligibility, 20-year service cap, 12-week average pay, statutory notice weeks, and £30,000 tax-free exemption.',
  },

  // 22. NHS Salary Calculator (Optional / Phase 2)
  'nhs-salary': {
    id: 'nhs-salary',
    url: '/nhs-salary-calculator/',
    pageType: 'calculator',
    primaryKeyword: 'nhs salary calculator',
    secondaryKeywords: ['nhs agenda for change take home pay calculator'],
    supportingKeywords: ['nhs pay bands 2026/27', 'nhs pension tiers'],
    questionKeywords: ['how is nhs take home pay calculated'],
    seoTitle: 'NHS Salary Calculator UK (2026/27) | Agenda for Change Pay',
    metaDescription:
      'Estimate NHS Agenda for Change take-home pay using verified 2026/27 pay circular bands and NHS Pension tiers.',
    h1: 'NHS Salary Calculator (2026/27)',
    notes: 'Optional Phase 2 calculator; only enabled if official 2026/27 NHS Employers pay values are verified.',
  },
};
