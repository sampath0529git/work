export type CategorySlug =
  | 'salary-pay-calculators'
  | 'tax-calculators'
  | 'pension-calculators'
  | 'employment-calculators'
  | 'self-employment-calculators';

export type CalculatorStatus = 'active' | 'optional-pending-verification';

export interface CategoryDefinition {
  slug: CategorySlug;
  url: `/${CategorySlug}/`;
  name: string;
  shortName: string;
  description: string;
  calculatorIds: string[];
}

export interface CalculatorDefinition {
  id: string;
  slug: string;
  url: `/${string}/`;
  name: string;
  shortName: string;
  primaryCategory: CategorySlug;
  categories: CategorySlug[];
  summary: string;
  popular: boolean;
  recentlyAdded?: boolean;
  status: CalculatorStatus;
  phaseGroup: 'salary-pay' | 'tax-ni' | 'pension' | 'employment' | 'nhs';
  relatedIds: string[];
}

export interface BlogCategoryDefinition {
  slug: string;
  url: `/blog/${string}/`;
  name: string;
  description: string;
}

export interface StaticRouteDefinition {
  url: `/${string}`;
  name: string;
  indexable: boolean;
  section: 'core' | 'legal' | 'blog';
}

export const SITE_CONFIG = {
  brandName: 'My Work Calculators',
  domain: 'https://myworkcalculators.co.uk',
  defaultTaxYearId: '2026-27' as const,
  positioning: 'UK Employment, Salary, Tax & Self-Employed Calculators',
  locale: 'en_GB',
  currency: 'GBP',
} as const;

export const CATEGORIES: CategoryDefinition[] = [
  {
    slug: 'salary-pay-calculators',
    url: '/salary-pay-calculators/',
    name: 'Salary & Pay Calculators',
    shortName: 'Salary & Pay',
    description:
      'Calculate UK take-home pay, hourly wages, pro-rata part-time salaries, overtime earnings, and student loan repayments for 2026/27.',
    calculatorIds: [
      'take-home-pay',
      'hourly-wage',
      'salary-to-hourly-rate',
      'part-time-salary',
      'overtime-pay',
      'student-loan-repayment',
    ],
  },
  {
    slug: 'tax-calculators',
    url: '/tax-calculators/',
    name: 'Tax & National Insurance Calculators',
    shortName: 'Tax & NI',
    description:
      'Estimate UK Income Tax, Class 1, Class 2 and Class 4 National Insurance, Employer NI, total employment cost, Self Assessment, and VAT.',
    calculatorIds: [
      'self-employed-tax',
      'sole-trader-tax',
      'self-assessment-tax',
      'freelance-tax',
      'vat',
      'national-insurance',
      'employer-ni',
      'employment-cost',
      'ir35',
    ],
  },
  {
    slug: 'pension-calculators',
    url: '/pension-calculators/',
    name: 'Pension Calculators',
    shortName: 'Pensions',
    description:
      'Compare salary sacrifice pension and EV schemes, workplace auto-enrolment contributions, HMRC pension tax relief, and illustrative drawdown.',
    calculatorIds: [
      'salary-sacrifice',
      'workplace-pension',
      'pension-tax-relief',
      'pension-drawdown',
    ],
  },
  {
    slug: 'employment-calculators',
    url: '/employment-calculators/',
    name: 'Employment & Statutory Pay Calculators',
    shortName: 'Employment',
    description:
      'Work out UK statutory annual leave entitlement, Statutory Sick Pay (SSP), Statutory Maternity Pay (SMP), redundancy pay, and NHS pay.',
    calculatorIds: [
      'annual-leave',
      'statutory-sick-pay',
      'maternity-pay',
      'redundancy',
      'nhs-salary',
    ],
  },
  {
    slug: 'self-employment-calculators',
    url: '/self-employment-calculators/',
    name: 'Self-Employment Calculators',
    shortName: 'Self-Employed',
    description:
      'Dedicated UK tax, Class 4 National Insurance, and Self Assessment planning tools for sole traders, freelancers, and self-employed workers.',
    calculatorIds: [
      'self-employed-tax',
      'sole-trader-tax',
      'self-assessment-tax',
      'freelance-tax',
      'ir35',
    ],
  },
];

export const CALCULATORS: CalculatorDefinition[] = [
  {
    id: 'take-home-pay',
    slug: 'take-home-pay-calculator',
    url: '/take-home-pay-calculator/',
    name: 'Take Home Pay Calculator',
    shortName: 'Take-Home Pay',
    primaryCategory: 'salary-pay-calculators',
    categories: ['salary-pay-calculators'],
    summary:
      'Calculate UK net pay after Income Tax, National Insurance, pension contributions, and student loans for England, Wales, NI, and Scotland.',
    popular: true,
    status: 'active',
    phaseGroup: 'salary-pay',
    relatedIds: ['national-insurance', 'salary-sacrifice', 'student-loan-repayment', 'salary-to-hourly-rate'],
  },
  {
    id: 'hourly-wage',
    slug: 'hourly-wage-calculator',
    url: '/hourly-wage-calculator/',
    name: 'Hourly Wage Calculator',
    shortName: 'Hourly Wage',
    primaryCategory: 'salary-pay-calculators',
    categories: ['salary-pay-calculators'],
    summary:
      'Convert an hourly rate and weekly working hours into daily, weekly, monthly, and annual gross earnings.',
    popular: true,
    status: 'active',
    phaseGroup: 'salary-pay',
    relatedIds: ['salary-to-hourly-rate', 'overtime-pay', 'part-time-salary', 'take-home-pay'],
  },
  {
    id: 'salary-to-hourly-rate',
    slug: 'salary-to-hourly-rate-calculator',
    url: '/salary-to-hourly-rate-calculator/',
    name: 'Salary to Hourly Rate Calculator',
    shortName: 'Salary to Hourly',
    primaryCategory: 'salary-pay-calculators',
    categories: ['salary-pay-calculators'],
    summary:
      'Find the equivalent hourly rate from an annual UK salary with explicit assumptions for weekly hours, working weeks, and paid holiday.',
    popular: false,
    status: 'active',
    phaseGroup: 'salary-pay',
    relatedIds: ['hourly-wage', 'part-time-salary', 'overtime-pay', 'annual-leave'],
  },
  {
    id: 'part-time-salary',
    slug: 'part-time-salary-calculator',
    url: '/part-time-salary-calculator/',
    name: 'Part-Time Salary Calculator',
    shortName: 'Part-Time Salary',
    primaryCategory: 'salary-pay-calculators',
    categories: ['salary-pay-calculators'],
    summary:
      'Calculate pro-rata gross and estimated take-home salary based on part-time hours as a proportion of full-time hours.',
    popular: false,
    status: 'active',
    phaseGroup: 'salary-pay',
    relatedIds: ['annual-leave', 'take-home-pay', 'salary-to-hourly-rate', 'hourly-wage'],
  },
  {
    id: 'overtime-pay',
    slug: 'overtime-pay-calculator',
    url: '/overtime-pay-calculator/',
    name: 'Overtime Pay Calculator',
    shortName: 'Overtime Pay',
    primaryCategory: 'salary-pay-calculators',
    categories: ['salary-pay-calculators'],
    summary:
      'Work out overtime pay using custom rate multipliers (1.25x, 1.5x, 2x) with optional estimated tax and National Insurance impact.',
    popular: false,
    status: 'active',
    phaseGroup: 'salary-pay',
    relatedIds: ['hourly-wage', 'take-home-pay', 'annual-leave', 'national-insurance'],
  },
  {
    id: 'student-loan-repayment',
    slug: 'student-loan-repayment-calculator',
    url: '/student-loan-repayment-calculator/',
    name: 'Student Loan Repayment Calculator',
    shortName: 'Student Loan',
    primaryCategory: 'salary-pay-calculators',
    categories: ['salary-pay-calculators'],
    summary:
      'Estimate annual and monthly UK student loan deductions across Plan 1, Plan 2, Plan 4, Plan 5, and Postgraduate Loans.',
    popular: false,
    recentlyAdded: true,
    status: 'active',
    phaseGroup: 'salary-pay',
    relatedIds: ['take-home-pay', 'salary-sacrifice', 'self-assessment-tax', 'part-time-salary'],
  },
  {
    id: 'self-employed-tax',
    slug: 'self-employed-tax-calculator',
    url: '/self-employed-tax-calculator/',
    name: 'Self-Employed Tax Calculator',
    shortName: 'Self-Employed Tax',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators', 'self-employment-calculators'],
    summary:
      'Calculate Income Tax and Class 4/Class 2 National Insurance on UK self-employed and freelance profits, including combined PAYE income.',
    popular: true,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['sole-trader-tax', 'self-assessment-tax', 'national-insurance', 'vat'],
  },
  {
    id: 'sole-trader-tax',
    slug: 'sole-trader-tax-calculator',
    url: '/sole-trader-tax-calculator/',
    name: 'Sole Trader Tax Calculator',
    shortName: 'Sole Trader Tax',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators', 'self-employment-calculators'],
    summary:
      'Calculate taxable profit from sole trader turnover and allowable business expenses, plus estimated Income Tax and Class 4 NI.',
    popular: false,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['self-employed-tax', 'self-assessment-tax', 'vat', 'national-insurance'],
  },
  {
    id: 'self-assessment-tax',
    slug: 'self-assessment-tax-calculator',
    url: '/self-assessment-tax-calculator/',
    name: 'Self Assessment Tax Calculator',
    shortName: 'Self Assessment',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators', 'self-employment-calculators'],
    summary:
      'Estimate your Self Assessment tax bill across employment, self-employment, and other income, including Payments on Account guidance.',
    popular: true,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['self-employed-tax', 'sole-trader-tax', 'student-loan-repayment', 'pension-tax-relief'],
  },
  {
    id: 'freelance-tax',
    slug: 'freelance-tax-calculator',
    url: '/freelance-tax-calculator/',
    name: 'Freelance Tax Calculator',
    shortName: 'Freelance Tax',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators', 'self-employment-calculators'],
    summary:
      'Calculate UK freelance tax from day rates, hourly wages, or annual turnover minus expenses or the £1,000 Trading Allowance for 2026/27.',
    popular: false,
    recentlyAdded: true,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['take-home-pay', 'sole-trader-tax', 'self-employed-tax', 'vat'],
  },
  {
    id: 'ir35',
    slug: 'ir35-calculator',
    url: '/ir35-calculator/',
    name: 'IR35 Take Home Pay Calculator',
    shortName: 'IR35 Calculator',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators', 'self-employment-calculators'],
    summary:
      'Compare Inside IR35 umbrella or deemed PAYE take-home pay against Outside IR35 Limited Company salary and dividends for 2026/27.',
    popular: true,
    recentlyAdded: true,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['freelance-tax', 'take-home-pay', 'sole-trader-tax', 'employer-ni'],
  },
  {
    id: 'vat',
    slug: 'vat-calculator',
    url: '/vat-calculator/',
    name: 'VAT Calculator',
    shortName: 'VAT Calculator',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators'],
    summary:
      'Add or remove UK VAT (20% standard, 5% reduced, or custom rate) from net or gross amounts with registration threshold notes.',
    popular: true,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['sole-trader-tax', 'self-employed-tax', 'employment-cost', 'self-assessment-tax'],
  },
  {
    id: 'national-insurance',
    slug: 'national-insurance-calculator',
    url: '/national-insurance-calculator/',
    name: 'National Insurance Calculator',
    shortName: 'National Insurance',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators'],
    summary:
      'Calculate UK National Insurance contributions with Class 1 (employee), Class 4, and Class 2 (self-employed) rules clearly separated.',
    popular: false,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['take-home-pay', 'employer-ni', 'self-employed-tax', 'salary-sacrifice'],
  },
  {
    id: 'employer-ni',
    slug: 'employer-ni-calculator',
    url: '/employer-ni-calculator/',
    name: 'Employer NI Calculator',
    shortName: 'Employer NI',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators'],
    summary:
      'Calculate Employer Class 1 secondary National Insurance contributions with category reliefs (under 21, apprentices) and Employment Allowance.',
    popular: false,
    recentlyAdded: true,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['employment-cost', 'national-insurance', 'salary-sacrifice', 'workplace-pension'],
  },
  {
    id: 'employment-cost',
    slug: 'employment-cost-calculator',
    url: '/employment-cost-calculator/',
    name: 'Employment Cost Calculator',
    shortName: 'Employment Cost',
    primaryCategory: 'tax-calculators',
    categories: ['tax-calculators'],
    summary:
      'Calculate the total UK cost to employ a staff member, combining gross salary, Employer NI, workplace pension, and optional statutory overheads.',
    popular: false,
    recentlyAdded: true,
    status: 'active',
    phaseGroup: 'tax-ni',
    relatedIds: ['employer-ni', 'workplace-pension', 'salary-sacrifice', 'annual-leave'],
  },
  {
    id: 'salary-sacrifice',
    slug: 'salary-sacrifice-calculator',
    url: '/salary-sacrifice-calculator/',
    name: 'Salary Sacrifice Calculator',
    shortName: 'Salary Sacrifice',
    primaryCategory: 'pension-calculators',
    categories: ['pension-calculators'],
    summary:
      'Compare UK salary sacrifice pension contributions and electric vehicle (EV) car schemes, showing Income Tax, NI, and BIK impacts.',
    popular: true,
    status: 'active',
    phaseGroup: 'pension',
    relatedIds: ['take-home-pay', 'pension-tax-relief', 'workplace-pension', 'employer-ni'],
  },
  {
    id: 'workplace-pension',
    slug: 'workplace-pension-calculator',
    url: '/workplace-pension-calculator/',
    name: 'Workplace Pension Calculator',
    shortName: 'Workplace Pension',
    primaryCategory: 'pension-calculators',
    categories: ['pension-calculators'],
    summary:
      'Calculate employee and employer auto-enrolment pension contributions on either qualifying earnings or total basic salary.',
    popular: false,
    status: 'active',
    phaseGroup: 'pension',
    relatedIds: ['salary-sacrifice', 'pension-tax-relief', 'take-home-pay', 'employment-cost'],
  },
  {
    id: 'pension-tax-relief',
    slug: 'pension-tax-relief-calculator',
    url: '/pension-tax-relief-calculator/',
    name: 'Pension Tax Relief Calculator',
    shortName: 'Pension Tax Relief',
    primaryCategory: 'pension-calculators',
    categories: ['pension-calculators'],
    summary:
      'Compare HMRC pension tax relief under Relief at Source and Net Pay arrangements across basic, higher, and additional tax bands.',
    popular: false,
    status: 'active',
    phaseGroup: 'pension',
    relatedIds: ['salary-sacrifice', 'workplace-pension', 'pension-drawdown', 'self-assessment-tax'],
  },
  {
    id: 'pension-drawdown',
    slug: 'pension-drawdown-calculator',
    url: '/pension-drawdown-calculator/',
    name: 'Pension Drawdown Calculator',
    shortName: 'Pension Drawdown',
    primaryCategory: 'pension-calculators',
    categories: ['pension-calculators'],
    summary:
      'Model illustrative pension pot longevity and taxable drawdown income with transparent growth, fee, and inflation assumptions.',
    popular: false,
    recentlyAdded: true,
    status: 'active',
    phaseGroup: 'pension',
    relatedIds: ['pension-tax-relief', 'workplace-pension', 'take-home-pay', 'salary-sacrifice'],
  },
  {
    id: 'annual-leave',
    slug: 'annual-leave-calculator',
    url: '/annual-leave-calculator/',
    name: 'Annual Leave Calculator',
    shortName: 'Annual Leave',
    primaryCategory: 'employment-calculators',
    categories: ['employment-calculators'],
    summary:
      'Calculate UK statutory holiday entitlement in days or hours for full-time, part-time, irregular-hours, and part-year leavers.',
    popular: true,
    status: 'active',
    phaseGroup: 'employment',
    relatedIds: ['part-time-salary', 'overtime-pay', 'maternity-pay', 'redundancy'],
  },
  {
    id: 'statutory-sick-pay',
    slug: 'statutory-sick-pay-calculator',
    url: '/statutory-sick-pay-calculator/',
    name: 'Statutory Sick Pay Calculator',
    shortName: 'Statutory Sick Pay',
    primaryCategory: 'employment-calculators',
    categories: ['employment-calculators'],
    summary:
      'Check Statutory Sick Pay (SSP) eligibility and estimate weekly or daily payments under current 2026/27 UK rules.',
    popular: false,
    status: 'active',
    phaseGroup: 'employment',
    relatedIds: ['maternity-pay', 'annual-leave', 'take-home-pay', 'employment-cost'],
  },
  {
    id: 'maternity-pay',
    slug: 'maternity-pay-calculator',
    url: '/maternity-pay-calculator/',
    name: 'Maternity Pay Calculator',
    shortName: 'Maternity Pay',
    primaryCategory: 'employment-calculators',
    categories: ['employment-calculators'],
    summary:
      'Estimate Statutory Maternity Pay (SMP) across the 6-week 90% earnings phase and remaining statutory weeks, plus eligibility checks.',
    popular: false,
    status: 'active',
    phaseGroup: 'employment',
    relatedIds: ['statutory-sick-pay', 'annual-leave', 'take-home-pay', 'part-time-salary'],
  },
  {
    id: 'redundancy',
    slug: 'redundancy-calculator',
    url: '/redundancy-calculator/',
    name: 'Redundancy Calculator',
    shortName: 'Redundancy Pay',
    primaryCategory: 'employment-calculators',
    categories: ['employment-calculators'],
    summary:
      'Calculate UK statutory redundancy pay using age multipliers, the 20-year service cap, and the statutory weekly pay cap.',
    popular: false,
    status: 'active',
    phaseGroup: 'employment',
    relatedIds: ['annual-leave', 'take-home-pay', 'employment-cost', 'part-time-salary'],
  },
  {
    id: 'nhs-salary',
    slug: 'nhs-salary-calculator',
    url: '/nhs-salary-calculator/',
    name: 'NHS Salary Calculator',
    shortName: 'NHS Salary',
    primaryCategory: 'employment-calculators',
    categories: ['employment-calculators'],
    summary:
      'Estimate NHS Agenda for Change take-home pay using verified 2026/27 pay bands and NHS Pension Scheme tiers where officially published.',
    popular: false,
    status: 'optional-pending-verification',
    phaseGroup: 'nhs',
    relatedIds: ['take-home-pay', 'workplace-pension', 'annual-leave', 'student-loan-repayment'],
  },
];

export const BLOG_CATEGORIES: BlogCategoryDefinition[] = [
  {
    slug: 'salary-pay',
    url: '/blog/salary-pay/',
    name: 'Salary & Pay Guides',
    description: 'UK PAYE tax codes, payslips, hourly rates, overtime, and student loan guides.',
  },
  {
    slug: 'tax-national-insurance',
    url: '/blog/tax-national-insurance/',
    name: 'Tax & National Insurance',
    description: 'Plain-English UK Income Tax, Scottish Tax, Employer NI, and VAT explanations.',
  },
  {
    slug: 'pensions-retirement',
    url: '/blog/pensions-retirement/',
    name: 'Pensions & Tax Relief',
    description: 'Guides on salary sacrifice, workplace pensions, tax relief, and drawdown rules.',
  },
  {
    slug: 'employment-rights',
    url: '/blog/employment-rights/',
    name: 'Employment Rights & Statutory Pay',
    description: 'Annual leave entitlement, SSP, maternity pay, and statutory redundancy guides.',
  },
  {
    slug: 'self-employment',
    url: '/blog/self-employment/',
    name: 'Self-Employment & Sole Traders',
    description: 'Self Assessment deadlines, allowable expenses, Class 4 NI, and freelancer tax.',
  },
];

export const STATIC_ROUTES: StaticRouteDefinition[] = [
  { url: '/', name: 'Homepage', indexable: true, section: 'core' },
  { url: '/calculators/', name: 'All Calculators Directory', indexable: true, section: 'core' },
  { url: '/blog/', name: 'UK Tax & Employment Guides', indexable: true, section: 'blog' },
  { url: '/about/', name: 'About My Work Calculators', indexable: true, section: 'legal' },
  { url: '/contact/', name: 'Contact', indexable: true, section: 'legal' },
  { url: '/privacy-policy/', name: 'Privacy Policy', indexable: true, section: 'legal' },
  { url: '/terms-and-conditions/', name: 'Terms & Conditions', indexable: true, section: 'legal' },
  { url: '/disclaimer/', name: 'Disclaimer', indexable: true, section: 'legal' },
];

export function getCalculatorById(id: string): CalculatorDefinition | undefined {
  return CALCULATORS.find((calc) => calc.id === id);
}

export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return CATEGORIES.find((cat) => cat.slug === slug);
}

export function getCalculatorsByCategory(slug: CategorySlug): CalculatorDefinition[] {
  return CALCULATORS.filter((calc) => calc.categories.includes(slug));
}
