import type { CategorySlug } from '@/data/routes';
import type { FaqItem } from '@/lib/seo/schema';

export interface CategoryToolSelectorItem {
  label: string;
  calculatorId: string;
  bestFor: string;
  url: `/${string}/`;
}

export interface CategoryContent {
  slug: CategorySlug;
  introParagraphs: string[];
  keyConsiderations: string[];
  toolSelector: CategoryToolSelectorItem[];
  faqs: FaqItem[];
}

export const HOMEPAGE_TRUST_PILLARS = [
  {
    number: '01',
    title: 'Built for the 2026/27 UK Tax Year',
    description:
      'Structured specifically for the 6 April 2026 to 5 April 2027 tax year, with separated tax-year configuration so historical and future updates remain cleanly isolated.',
  },
  {
    number: '02',
    title: 'England, Wales, NI & Scotland Support',
    description:
      'Scottish Income Tax bands and rates are modelled separately from rest-of-UK (rUK) thresholds, alongside Class 1, Class 2, and Class 4 National Insurance distinctions.',
  },
  {
    number: '03',
    title: 'Transparent Methodology & Rounding',
    description:
      'Every calculator states its explicit assumptions, payroll period basis, statutory caps, and penny-accurate rounding policy right beside the results.',
  },
  {
    number: '04',
    title: 'Sourced from Official Publications',
    description:
      'Rates, thresholds, and statutory entitlements are traced directly to GOV.UK, HMRC, and Revenue Scotland publications, with any pending or illustrative figures clearly flagged.',
  },
] as const;

export const HOMEPAGE_FAQS: FaqItem[] = [
  {
    question: 'Which UK tax year do My Work Calculators cover?',
    answer:
      'All calculators are configured for the 2026/27 UK tax year, which runs from 6 April 2026 to 5 April 2027. Where figures depend on individual circumstances, tax codes, or pending official circulars, those assumptions are clearly stated alongside your estimate.',
  },
  {
    question: 'Do these calculators cover Scottish Income Tax as well as England, Wales, and Northern Ireland?',
    answer:
      'Yes. Salary, take-home pay, Self Assessment, and pension tax relief tools separate Scottish taxpayers from rest-of-UK (England, Wales, and Northern Ireland) taxpayers because Scotland sets distinct Income Tax bands and rates while UK-wide National Insurance thresholds apply across all nations.',
  },
  {
    question: 'Are self-employed and PAYE National Insurance calculated differently?',
    answer:
      'Yes. Employees pay Class 1 National Insurance on earnings per pay period, whereas sole traders and freelancers pay Class 4 National Insurance on annual taxable profits above the Lower Profits Limit, alongside Class 2 rules. Our calculators keep employee and self-employed NI strictly separated.',
  },
  {
    question: 'Are the results guaranteed to match my payslip or HMRC Self Assessment bill?',
    answer:
      'No. These tools provide estimates for general information purposes only. Actual payroll figures or HMRC assessments can differ due to cumulative tax codes, benefits in kind, irregular pay periods, Gift Aid, or individual allowances.',
  },
];

export const CATEGORY_CONTENT: Record<CategorySlug, CategoryContent> = {
  'salary-pay-calculators': {
    slug: 'salary-pay-calculators',
    introParagraphs: [
      'Understanding what you actually earn in the UK requires looking beyond an headline annual salary or hourly rate. Under PAYE, your net take-home pay depends on your Personal Allowance, tax code, whether you pay Scottish or rest-of-UK Income Tax, Category A employee National Insurance contributions, workplace pension deductions, and any active student loan plans.',
      'Our Salary and Pay calculators cover the full range of everyday UK wage questions for the 2026/27 tax year (6 April 2026 to 5 April 2027). Whether you are comparing a salaried job offer against an hourly contract, converting a full-time equivalent salary into part-time pro-rata pay, checking how overtime multipliers affect your monthly payslip, or modelling Plan 1, 2, 4, 5, and Postgraduate student loan repayments, each tool presents clear weekly, monthly, and annual breakdowns.',
      'Where assumptions matter—such as the number of working weeks per year, whether paid annual leave is included in an hourly rate conversion, or whether pension contributions use Salary Sacrifice, Net Pay, or Relief at Source—those settings are adjustable and explained transparently.',
    ],
    keyConsiderations: [
      'Rest-of-UK (England, Wales, Northern Ireland) vs Scottish Income Tax bands',
      'Standard 1257L and custom PAYE tax codes, plus Personal Allowance taper over £100,000',
      'Weekly, fortnightly, four-weekly, monthly, and annual pay period breakdowns',
      'Plan 1, Plan 2, Plan 4, Plan 5, and Postgraduate student loan thresholds',
    ],
    toolSelector: [
      {
        label: 'Annual salary payslip net check',
        calculatorId: 'take-home-pay',
        bestFor: 'Full PAYE payslip breakdown, tax codes, pensions, student loans, and bonus impact.',
        url: '/take-home-pay-calculator/',
      },
      {
        label: 'Paid by the hour (shift & wage checks)',
        calculatorId: 'hourly-wage',
        bestFor: 'Turning an hourly wage into weekly/annual pay with April 2026 minimum wage checks.',
        url: '/hourly-wage-calculator/',
      },
      {
        label: 'Convert annual salary to hourly rate',
        calculatorId: 'salary-to-hourly-rate',
        bestFor: 'Comparing 52 paid weeks vs 46.4 physically worked weeks with net hourly rates.',
        url: '/salary-to-hourly-rate-calculator/',
      },
      {
        label: 'Pro-rata part-time or term-time pay',
        calculatorId: 'part-time-salary',
        bestFor: 'Scaling an FTE salary by contracted hours or days plus 5.6-week pro-rata holiday.',
        url: '/part-time-salary-calculator/',
      },
    ],
    faqs: [
      {
        question: 'How is UK take-home pay calculated from gross salary?',
        answer:
          'Gross salary is reduced by any pre-tax Salary Sacrifice or Net Pay pension contributions before calculating Income Tax using your tax code and regional bands. Employee Class 1 National Insurance and any student loan repayments are calculated separately on qualifying earnings to arrive at your net pay.',
      },
      {
        question: 'How do I convert an annual salary into an hourly rate accurately?',
        answer:
          'Divide your annual gross salary by your annual paid hours (weekly contracted hours multiplied by 52 weeks if paid annual leave is included, or by actual worked weeks if excluding holiday). Our Salary to Hourly Rate calculator lets you test both assumptions explicitly.',
      },
      {
        question: 'Do part-time workers pay Income Tax and National Insurance?',
        answer:
          'Yes, if your part-time earnings exceed the tax-free Personal Allowance or the National Insurance Primary Threshold for your pay period. Pro-rata calculations reduce gross pay proportionally by hours worked, while tax thresholds remain fixed per taxpayer.',
      },
    ],
  },
  'tax-calculators': {
    slug: 'tax-calculators',
    introParagraphs: [
      'UK tax and National Insurance obligations vary significantly depending on whether income comes from PAYE employment, self-employed sole trading, or business turnover subject to VAT. Mixing up Class 1 employee NI, Class 1 secondary employer NI, and Class 4 self-employed NI is one of the most common sources of confusion when budgeting.',
      'This hub brings together seven core UK tax tools designed for the 2026/27 tax year. Employees can check Income Tax and Class 1 NI deductions, while sole traders, freelancers, and Self Assessment filers can model taxable profits after allowable business expenses, Class 4 NI, and Payments on Account estimates. Businesses and hiring managers can also calculate secondary Employer NI—factoring in under-21, apprentice, and Employment Allowance rules—as well as total employment cost and 20% or 5% VAT additions and removals.',
      'Each calculator uses verified statutory frameworks and clearly separates official liabilities from illustrative planning estimates so you can prepare cash reserves accurately.',
    ],
    keyConsiderations: [
      'Strict separation between Class 1 (PAYE), Employer Class 1, and Class 4/Class 2 (self-employed)',
      'Allowable business expenses vs turnover for sole traders and freelancers',
      'VAT addition and reverse-extraction from gross invoices at 20%, 5%, or custom rates',
      'Employer NI secondary thresholds, category reliefs, and total cost-to-employ breakdowns',
    ],
    toolSelector: [
      {
        label: 'Check Class 1 Employee, Class 4 or Class 3 NI',
        calculatorId: 'national-insurance',
        bestFor: 'Comparing NI categories (A–Z), voluntary Class 3 top-ups, and self-employed NI.',
        url: '/national-insurance-calculator/',
      },
      {
        label: 'Calculate Employer NI (15% above £5,000)',
        calculatorId: 'employer-ni',
        bestFor: 'Multi-staff payroll NI, £10,500 Employment Allowance, and under-21/apprentice reliefs.',
        url: '/employer-ni-calculator/',
      },
      {
        label: 'Budget total cost to hire an employee',
        calculatorId: 'employment-cost',
        bestFor: 'Combining gross salary, 15% Employer NI, 3% pension, Class 1A benefits, and overheads.',
        url: '/employment-cost-calculator/',
      },
      {
        label: 'Add or remove VAT / Flat Rate Scheme',
        calculatorId: 'vat',
        bestFor: '20%/5% gross-to-net invoice calculations, Flat Rate, and VAT Margin Schemes.',
        url: '/vat-calculator/',
      },
    ],
    faqs: [
      {
        question: 'What is the difference between Income Tax and National Insurance?',
        answer:
          'Income Tax is charged on total annual taxable income across regional bands (rUK or Scotland) after your Personal Allowance. National Insurance is charged separately on earned income or trading profits—per pay period for employees (Class 1) or on annual profits for the self-employed (Class 4).',
      },
      {
        question: 'How do I remove 20% VAT from a gross UK price?',
        answer:
          'To remove 20% VAT from a VAT-inclusive gross amount, divide the gross figure by 1.2 (not by multiplying by 0.8). The net price is Gross / 1.2, and the VAT element is Gross minus Net, or one-sixth of the gross total.',
      },
      {
        question: 'What counts towards the total cost to employ someone in the UK?',
        answer:
          'Beyond gross salary, employers pay secondary Class 1 Employer National Insurance above the secondary threshold and at least the minimum statutory employer workplace pension contribution on qualifying earnings, plus optional costs such as holiday cover or Employer Liability overheads.',
      },
    ],
  },
  'pension-calculators': {
    slug: 'pension-calculators',
    introParagraphs: [
      'How your UK workplace or personal pension contributions are deducted can have a major impact on both your current take-home pay and your long-term retirement pot. Under UK rules, contributions typically operate through one of three methods: Salary Sacrifice, Net Pay arrangements, or Relief at Source, and each treats Income Tax and National Insurance differently.',
      'Our Pension Calculators help you compare these methods side by side for the 2026/27 tax year (6 April 2026 to 5 April 2027). You can model auto-enrolment workplace pension minimums on qualifying earnings versus full basic salary, inspect how basic-rate 20% relief at source works compared with higher-rate or Scottish intermediate, higher, advanced, and top-rate relief claims, and compare pension salary sacrifice against electric vehicle (EV) salary sacrifice schemes using Benefit-in-Kind rules.',
      'For those approaching retirement or reviewing sustainable withdrawals, the Pension Drawdown Calculator offers an illustrative projection showing how withdrawal rates, investment growth, annual platform charges, and inflation assumptions interact over time without making unrealistic return promises.',
    ],
    keyConsiderations: [
      'Salary Sacrifice vs Net Pay vs Relief at Source tax and National Insurance differences',
      'Auto-enrolment qualifying earnings bands compared with pensionable basic salary',
      'EV salary sacrifice Benefit-in-Kind (BIK) tax calculations alongside pension sacrifice',
      'Illustrative drawdown projections with transparent inflation and fee inputs',
    ],
    toolSelector: [
      {
        label: 'Compare pension or EV Salary Sacrifice savings',
        calculatorId: 'salary-sacrifice',
        bestFor: 'Measuring Income Tax + 8%/2% NI savings and electric car Benefit-in-Kind impact.',
        url: '/salary-sacrifice-calculator/',
      },
      {
        label: 'Check 8% auto-enrolment workplace pension splits',
        calculatorId: 'workplace-pension',
        bestFor: 'Comparing Qualifying Earnings (£6,240–£50,270) vs Total Salary vs Basic Pay.',
        url: '/workplace-pension-calculator/',
      },
      {
        label: 'Claim higher-rate HMRC Pension Tax Relief',
        calculatorId: 'pension-tax-relief',
        bestFor: 'Checking Relief at Source top-ups vs Net Pay relief and £60,000 Annual Allowance.',
        url: '/pension-tax-relief-calculator/',
      },
      {
        label: 'Plan retirement pension drawdown & tax-free cash',
        calculatorId: 'pension-drawdown',
        bestFor: 'Modelling 25% tax-free lump sums, pot longevity, State Pension, and GAD limits.',
        url: '/pension-drawdown-calculator/',
      },
    ],
    faqs: [
      {
        question: 'Why does Salary Sacrifice save more than standard pension contributions?',
        answer:
          'Under Salary Sacrifice, you exchange part of your gross salary for a direct employer pension contribution. Because your contractual gross pay is lower, you save both Income Tax and employee National Insurance, and your employer also saves Employer NI.',
      },
      {
        question: 'What is the difference between Relief at Source and Net Pay?',
        answer:
          'Under Net Pay, pension contributions are deducted from gross pay before Income Tax is calculated, giving full relief immediately. Under Relief at Source, contributions come from net pay and the provider claims 20% basic-rate relief automatically; higher-rate and Scottish taxpayers above basic rate claim extra relief via HMRC.',
      },
      {
        question: 'Are pension drawdown calculator results guaranteed?',
        answer:
          'No. Drawdown projections are strictly illustrative because real investment returns fluctuate, fees vary by provider, and future inflation and tax rules can change.',
      },
    ],
  },
  'employment-calculators': {
    slug: 'employment-calculators',
    introParagraphs: [
      'UK employment rights and statutory pay entitlements follow strict statutory formulas governed by the Employment Rights Act, HMRC payroll rules, and official GOV.UK guidance. Calculating them accurately matters equally to employees checking their payslip, holiday balance, or exit settlement and employers managing statutory payroll compliance across full-time, part-time, and irregular working patterns.',
      'Our Employment and Statutory Pay calculators cover statutory annual leave entitlement—including 5.6-week pro-rata calculations, hours-based shift workers, and mid-year leavers—as well as Statutory Sick Pay (SSP), Statutory Maternity Pay (SMP) across the initial 6-week 90% earnings period and remaining 33 statutory weeks, and statutory redundancy pay using age-based multipliers, the 20-year service cap, and the statutory weekly pay cap.',
      'Where contractual company schemes (such as enhanced maternity pay, occupational sick pay, or contractual redundancy packages) may exceed statutory minimums, each calculator clearly labels statutory limits and highlights where your written employment contract or staff handbook may provide higher amounts.',
    ],
    keyConsiderations: [
      '5.6-week statutory holiday entitlement, 28-day full-time cap, and pro-rata leaver rules',
      'Statutory Sick Pay (SSP) eligibility and qualifying-day calculations for 2026/27',
      'Statutory Maternity Pay (SMP): 6 weeks at 90% AWE plus up to 33 weeks at statutory rate',
      'Statutory redundancy multipliers (0.5x, 1x, 1.5x) capped at 20 years and statutory weekly cap',
    ],
    toolSelector: [
      {
        label: 'Calculate 5.6-week statutory holiday entitlement',
        calculatorId: 'annual-leave',
        bestFor: 'Days/hours pro-rata leave, 12.07% irregular-hours accrual, and leaver settlements.',
        url: '/annual-leave-calculator/',
      },
      {
        label: 'Check Day-1 2026/27 Statutory Sick Pay (SSP)',
        calculatorId: 'statutory-sick-pay',
        bestFor: 'Working out £123.25/wk or 80% AWE sick pay across qualifying sickness days.',
        url: '/statutory-sick-pay-calculator/',
      },
      {
        label: 'Estimate 39-week Statutory Maternity Pay (SMP)',
        calculatorId: 'maternity-pay',
        bestFor: '6 weeks at 90% AWE plus 33 weeks at £194.32/wk, Qualifying Week & KIT days.',
        url: '/maternity-pay-calculator/',
      },
      {
        label: 'Calculate statutory redundancy payout & notice',
        calculatorId: 'redundancy',
        bestFor: 'Tax-free payouts using 0.5x/1x/1.5x age tiers, £751/wk GB cap, and 20-year cap.',
        url: '/redundancy-calculator/',
      },
    ],
    faqs: [
      {
        question: 'How is statutory annual leave calculated for part-time workers or leavers?',
        answer:
          'Most UK workers are entitled to 5.6 weeks of paid annual leave per year, capped at 28 days for someone working five or more days a week. Part-time staff receive 5.6 multiplied by their weekly working days or hours, and mid-year leavers receive a pro-rata share based on the proportion of the leave year worked.',
      },
      {
        question: 'How is Statutory Redundancy Pay calculated in the UK?',
        answer:
          'Statutory redundancy pay gives 0.5 week’s pay for each full year of service under age 22, 1 week’s pay for each full year aged 22 to 40, and 1.5 weeks’ pay for each full year aged 41 or over, capped at 20 years of service and the official statutory weekly pay cap.',
      },
      {
        question: 'Is Statutory Maternity Pay paid at 90% for the full 39 weeks?',
        answer:
          'No. Statutory Maternity Pay (SMP) is paid at 90% of average weekly earnings (AWE) before tax for the first 6 weeks, followed by up to 33 weeks at the statutory weekly rate or 90% of AWE, whichever is lower.',
      },
    ],
  },
  'self-employment-calculators': {
    slug: 'self-employment-calculators',
    introParagraphs: [
      'If you work for yourself in the UK as a sole trader, independent contractor, or freelancer, you are responsible for calculating and reporting your own taxable profits through HMRC Self Assessment rather than having tax deducted automatically via PAYE. Setting aside the right percentage of every client invoice helps prevent unexpected January and July tax bills.',
      'Our Self-Employment Calculators share a dedicated UK sole trader tax engine tailored to 2026/27 rules (6 April 2026 to 5 April 2027) across England, Wales, Northern Ireland, and Scotland. You can start from total business turnover and deduct allowable business expenses, see how Class 4 National Insurance (and Class 2 rules) apply to annual trading profits rather than Class 1 employee NI, and combine self-employed profits with PAYE employment income if you hold both a salaried job and side-business income.',
      'Each page also explains key practical areas including the £1,000 trading allowance, how Payments on Account work for 31 January and 31 July HMRC deadlines, student loan interaction under Self Assessment, and how sole trader taxation differs conceptually from operating through a limited company.',
    ],
    keyConsiderations: [
      'Turnover minus allowable expenses (or £1,000 trading allowance) equals taxable profit',
      'Combined PAYE salary plus self-employed profit tax band calculations',
      'Class 4 National Insurance on profits with Class 2 small profits threshold clarity',
      'Payments on Account guidance for 31 January and 31 July HMRC deadlines',
    ],
    toolSelector: [
      {
        label: 'Employed + side-income or quick self-employed check',
        calculatorId: 'self-employed-tax',
        bestFor: 'Stacking trading profit onto PAYE salary to find Income Tax and Class 4 NI.',
        url: '/self-employed-tax-calculator/',
      },
      {
        label: 'Full Sole Trader profit vs Limited Company comparison',
        calculatorId: 'sole-trader-tax',
        bestFor: 'Turnover minus expenses, quarterly tax set-aside, and Ltd dividend extraction.',
        url: '/sole-trader-tax-calculator/',
      },
      {
        label: 'Full SA100 return with property, dividends & CIS',
        calculatorId: 'self-assessment-tax',
        bestFor: 'Combining PAYE, P60, rental income, savings, Gift Aid, and Payments on Account.',
        url: '/self-assessment-tax-calculator/',
      },
      {
        label: 'Day-rate freelancer or Inside vs Outside IR35 check',
        calculatorId: 'freelance-tax',
        bestFor: 'Dedicated freelance day-rate billing (/freelance-tax-calculator/) or IR35 Umbrella vs Ltd.',
        url: '/freelance-tax-calculator/',
      },
    ],
    faqs: [
      {
        question: 'Do self-employed workers pay Class 1 National Insurance?',
        answer:
          'No. Self-employed sole traders and freelancers do not pay Class 1 National Insurance on their trading profits. Instead, they pay Class 4 National Insurance on annual taxable profits above the Lower Profits Limit, alongside applicable Class 2 rules.',
      },
      {
        question: 'What is the difference between turnover and taxable profit?',
        answer:
          'Turnover is the total gross income your business invoices or receives before costs. Taxable profit is your turnover minus allowable business expenses (or the £1,000 trading allowance if higher), and Income Tax and Class 4 NI are charged on taxable profit, not turnover.',
      },
      {
        question: 'When are Payments on Account required under Self Assessment?',
        answer:
          'Payments on Account are advance payments towards your next tax bill due by 31 January and 31 July if your previous Self Assessment tax bill was over £1,000 and less than 80% of your total tax was collected at source through PAYE.',
      },
    ],
  },
};
