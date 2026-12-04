export interface BlogArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
  keyPoints?: string[];
}

export interface BlogArticle {
  slug: string;
  url: `/blog/${string}/`;
  categorySlug:
    | 'salary-pay'
    | 'tax-national-insurance'
    | 'pensions-retirement'
    | 'employment-rights'
    | 'self-employment';
  title: string;
  seoTitle: string;
  metaDescription: string;
  excerpt: string;
  publishedAt: string;
  lastReviewed: string;
  readingMinutes: number;
  sections: BlogArticleSection[];
  relatedCalculatorIds: string[];
  officialSources: Array<{ label: string; url: string }>;
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'how-uk-take-home-pay-is-calculated-2026-27',
    url: '/blog/how-uk-take-home-pay-is-calculated-2026-27/',
    categorySlug: 'salary-pay',
    title: 'How UK Take-Home Pay Is Calculated in 2026/27',
    seoTitle: 'How UK Take-Home Pay Is Calculated (2026/27 Guide) | My Work Calculators',
    metaDescription:
      'Step-by-step guide to UK payslips in 2026/27: PAYE tax codes, Personal Allowance tapering, Class 1 NI, pension methods, and student loan repayments.',
    excerpt:
      'A clear payslip walkthrough covering the £12,570 Personal Allowance, rUK vs Scottish Income Tax bands, 8% Class 1 National Insurance, pensions, and student loans.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-02',
    readingMinutes: 6,
    sections: [
      {
        id: 'tax-codes-and-personal-allowance',
        heading: '1. Tax Codes and the £12,570 Personal Allowance',
        paragraphs: [
          'For most UK employees in the 2026/27 tax year (6 April 2026 to 5 April 2027), the standard PAYE tax code is 1257L in England, Wales, and Northern Ireland, or S1257L in Scotland. This gives £12,570 of tax-free Personal Allowance across the year.',
          'Once adjusted net income exceeds £100,000, the Personal Allowance reduces by £1 for every £2 earned above £100,000, reaching £0 at £125,140. Emergency and flat-rate codes such as BR (20%), D0 (40%), D1 (45%), or 0T (£0 allowance) remove the standard allowance.',
        ],
        keyPoints: [
          '1257L / S1257L: £12,570 standard Personal Allowance',
          '£100,000–£125,140: £1-per-£2 Personal Allowance taper',
          'K codes add a notional taxable benefit rather than granting an allowance',
        ],
      },
      {
        id: 'income-tax-and-national-insurance',
        heading: '2. Income Tax vs Class 1 Employee National Insurance',
        paragraphs: [
          'In England, Wales, and Northern Ireland, taxable pay above the Personal Allowance is taxed at 20% (Basic rate up to £50,270 total income on 1257L), 40% (Higher rate from £50,271 to £125,140), and 45% (Additional rate above £125,140).',
          'Employee Class 1 National Insurance (Category A) runs separately on a per-pay-period basis at 8% on earnings between £12,570 and £50,270 per year (£1,048–£4,189/month) and 2% above £50,270. Unlike Income Tax, National Insurance rules are identical across Scotland and the rest of the UK.',
        ],
      },
      {
        id: 'pensions-and-student-loans',
        heading: '3. Pension Methods and Student Loan Repayments',
        paragraphs: [
          'How your workplace pension is deducted directly changes your tax bill. Salary Sacrifice reduces gross pay before Income Tax, Class 1 NI, and student loan deductions are calculated. Net Pay arrangements (used by schemes such as the Teachers’ Pension Scheme and NHS Pension) deduct before Income Tax only, while Relief at Source deducts 80% after tax and adds 20% directly into your pension pot.',
          'Student loans deduct 9% above verified 2026/27 plan thresholds—Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 (£33,795), and Plan 5 (£25,000)—plus 6% above £21,000 for Postgraduate Loans running concurrently.',
        ],
      },
    ],
    relatedCalculatorIds: ['take-home-pay', 'student-loan-repayment', 'salary-to-hourly-rate'],
    officialSources: [
      { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
      { label: 'GOV.UK: National Insurance rates and letters', url: 'https://www.gov.uk/national-insurance-rates-letters' },
      { label: 'GOV.UK: Repaying your student loan', url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay' },
    ],
  },
  {
    slug: 'scottish-vs-ruk-income-tax-2026-27',
    url: '/blog/scottish-vs-ruk-income-tax-2026-27/',
    categorySlug: 'tax-national-insurance',
    title: 'Scottish Income Tax vs England, Wales & NI in 2026/27',
    seoTitle: 'Scottish vs rUK Income Tax Bands & Employer NI (2026/27) | My Work Calculators',
    metaDescription:
      'Compare 2026/27 Scottish six-band Income Tax (19%–48%) against rUK rates (20%/40%/45%), plus UK-wide Class 1 and Employer NI rules.',
    excerpt:
      'Understand exactly where Scottish Income Tax diverges from England, Wales, and Northern Ireland—and which UK taxes stay identical everywhere.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-02',
    readingMinutes: 5,
    sections: [
      {
        id: 'scottish-six-bands',
        heading: '1. The Six Scottish Income Tax Bands for 2026/27',
        paragraphs: [
          'Taxpayers whose main residence is in Scotland receive an S-prefixed PAYE code (such as S1257L) and pay Scottish Income Tax on non-savings, non-dividend income such as salaries, bonuses, and self-employed profits.',
          'For 2026/27, Scottish Income Tax after the £12,570 Personal Allowance consists of Starter 19% (£12,571–£16,537), Basic 20% (£16,538–£29,526), Intermediate 21% (£29,527–£43,662), Higher 42% (£43,663–£75,000), Advanced 45% (£75,001–£125,140), and Top 48% above £125,140.',
        ],
        keyPoints: [
          'Starter (19%) & Basic (20%) apply up to £29,526 on S1257L',
          'Higher rate (42%) starts at £43,663 in Scotland vs 40% at £50,271 in rUK',
          'Advanced (45%) applies from £75,001 and Top (48%) above £125,140',
        ],
      },
      {
        id: 'reserved-uk-wide-taxes',
        heading: '2. National Insurance, Dividends & Employer NI Stay UK-Wide',
        paragraphs: [
          'National Insurance is reserved to Westminster: Class 1 Employee NI (8% / 2%), Class 4 Self-Employed NI (6% / 2%), and Employer Secondary NI (15% above the £5,000 annual Secondary Threshold, with the £10,500 Employment Allowance) apply identically across Scotland, England, Wales, and Northern Ireland.',
          'Similarly, savings interest and dividend tax rates (10.75% basic, 35.75% higher, and 39.35% additional above the £500 dividend allowance in 2026/27) use UK-wide rUK bands even for Scottish residents.',
        ],
      },
    ],
    relatedCalculatorIds: ['take-home-pay', 'national-insurance', 'employer-ni', 'employment-cost'],
    officialSources: [
      { label: 'GOV.UK: Scottish Income Tax rates and bands', url: 'https://www.gov.uk/scottish-income-tax' },
      { label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027', url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027' },
    ],
  },
  {
    slug: 'salary-sacrifice-pension-vs-ev-2026-27',
    url: '/blog/salary-sacrifice-pension-vs-ev-2026-27/',
    categorySlug: 'pensions-retirement',
    title: 'Salary Sacrifice Pensions vs EV Car Schemes Explained (2026/27)',
    seoTitle: 'Salary Sacrifice Pension & EV Car Scheme Guide (2026/27) | My Work Calculators',
    metaDescription:
      'Compare pension salary sacrifice, Net Pay, Relief at Source, and 2026/27 4% electric vehicle Benefit-in-Kind tax savings.',
    excerpt:
      'How contractual salary sacrifice cuts both Income Tax and Class 1 National Insurance, plus how the 2026/27 4% EV BIK charge works.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-02',
    readingMinutes: 5,
    sections: [
      {
        id: 'why-salary-sacrifice-saves-ni',
        heading: '1. Why Salary Sacrifice Saves Both Tax and National Insurance',
        paragraphs: [
          'Under a valid salary sacrifice arrangement, you agree to reduce your contractual gross pay in exchange for an equivalent employer pension contribution or non-cash benefit. Because contractual gross salary drops, you save both Income Tax and 8% (or 2%) Employee Class 1 National Insurance.',
          'Your employer also saves 15% Secondary Employer NI on the sacrificed sum, which many UK employers partially or fully pass back into your pension pot.',
        ],
        keyPoints: [
          'Basic-rate rUK taxpayer saves 28% (20% Income Tax + 8% NI) via pension salary sacrifice',
          'Higher-rate rUK taxpayer saves 42% (40% Income Tax + 2% NI)',
          'Salary sacrifice cannot lawfully push hourly cash pay below the £12.71/hr National Living Wage (age 21+)',
        ],
      },
      {
        id: 'ev-bik-2026-27',
        heading: '2. Zero-Emission Electric Vehicle (EV) Schemes in 2026/27',
        paragraphs: [
          'Electric car salary sacrifice deducts the gross monthly lease from pay before Income Tax and NI, but HMRC charges Benefit-in-Kind (BIK) Income Tax on the vehicle’s P11D list price. For 2026/27, the official zero-emission EV BIK rate is 4%.',
          'For example, on a £40,000 P11D electric vehicle, the taxable BIK value is £1,600/year—costing £320/year for a 20% taxpayer or £640/year for a 40% taxpayer in rUK, while the gross lease reduction still generates full Income Tax and NI savings.',
        ],
      },
      {
        id: 'net-pay-vs-relief-at-source',
        heading: '3. Relief at Source vs Net Pay for Higher Earners',
        paragraphs: [
          'If your workplace pension uses Relief at Source rather than salary sacrifice or Net Pay, your provider automatically claims 20% basic-rate relief on your contribution. Higher-rate (40%) and additional-rate (45%) taxpayers—or Scottish Intermediate/Higher earners—must claim the remaining tax relief directly from HMRC.',
        ],
      },
    ],
    relatedCalculatorIds: [
      'salary-sacrifice',
      'workplace-pension',
      'pension-tax-relief',
      'pension-drawdown',
    ],
    officialSources: [
      { label: 'GOV.UK: Salary sacrifice and the effects on PAYE', url: 'https://www.gov.uk/guidance/salary-sacrifice-and-the-effects-on-paye' },
      { label: 'GOV.UK: Tax on your private pension contributions', url: 'https://www.gov.uk/tax-on-your-private-pension-contributions' },
      { label: 'GOV.UK: Company car Benefit-in-Kind', url: 'https://www.gov.uk/expenses-and-benefits-company-cars' },
    ],
  },
  {
    slug: 'uk-holiday-entitlement-and-ssp-rules-2026-27',
    url: '/blog/uk-holiday-entitlement-and-ssp-rules-2026-27/',
    categorySlug: 'employment-rights',
    title: 'UK Annual Leave & Statutory Sick Pay Rules for 2026/27',
    seoTitle: 'UK Annual Leave, SSP April 2026 & SMP Rules (2026/27) | My Work Calculators',
    metaDescription:
      'Understand UK statutory annual leave (5.6 weeks / 12.07%), April 2026 day-1 Statutory Sick Pay (£123.25/wk or 80%), SMP, and redundancy caps.',
    excerpt:
      'Key 2026/27 UK statutory employment rules including the April 2026 Statutory Sick Pay day-1 reform, holiday pro-rating, SMP, and redundancy caps.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-02',
    readingMinutes: 5,
    sections: [
      {
        id: 'statutory-annual-leave',
        heading: '1. Statutory Annual Leave and Irregular-Hours Accrual',
        paragraphs: [
          'Full-time UK employees working 5 days a week receive at least 5.6 weeks of paid annual leave, capped at 28 days by statute. Part-time employees receive 5.6 × their weekly days or hours—for example, 3 days/week × 5.6 = 16.8 days per year.',
          'Irregular-hours and part-year workers accrue leave at 12.07% of hours worked in each pay period. When joining or leaving partway through a leave year, statutory entitlement is prorated across calendar days employed.',
        ],
      },
      {
        id: 'april-2026-ssp-reform',
        heading: '2. Statutory Sick Pay (SSP) Reforms Effective 6 April 2026',
        paragraphs: [
          'From 6 April 2026, Statutory Sick Pay is payable from day 1 of sickness (removing the previous three waiting days) and the Lower Earnings Limit requirement is removed so lower-paid workers qualify.',
          'The 2026/27 weekly SSP rate is the lower of £123.25 per week or 80% of Average Weekly Earnings (AWE), payable for up to 28 weeks per sickness period.',
        ],
        keyPoints: [
          'Waiting days from 6 April 2026: 0 days (paid from Day 1)',
          'Weekly SSP rate: £123.25 or 80% of AWE, whichever is lower',
          'Statutory Maternity Pay (SMP): 6 weeks at 90% AWE + 33 weeks at £194.32/wk (min AWE £129/wk)',
          'Statutory Redundancy weekly pay cap: £751/week (max £22,530 over 20 years)',
        ],
      },
    ],
    relatedCalculatorIds: ['annual-leave', 'statutory-sick-pay', 'maternity-pay', 'redundancy'],
    officialSources: [
      { label: 'GOV.UK: Holiday entitlement rights', url: 'https://www.gov.uk/holiday-entitlement-rights' },
      { label: 'GOV.UK: Statutory Sick Pay (SSP)', url: 'https://www.gov.uk/statutory-sick-pay' },
      { label: 'GOV.UK: Statutory redundancy pay', url: 'https://www.gov.uk/redundancy-your-rights/redundancy-pay' },
    ],
  },
  {
    slug: 'self-employed-tax-class-4-ni-guide-2026-27',
    url: '/blog/self-employed-tax-class-4-ni-guide-2026-27/',
    categorySlug: 'self-employment',
    title: 'Self-Employed Tax, Class 4 NI & Self Assessment in 2026/27',
    seoTitle: 'Self-Employed Tax & Class 4 NI Guide (2026/27) | My Work Calculators',
    metaDescription:
      'Complete 2026/27 UK sole trader and freelancer tax guide: £1,000 trading allowance, 6%/2% Class 4 NI, voluntary Class 2, and Payments on Account.',
    excerpt:
      'How sole traders and freelancers calculate taxable profit, Class 4 National Insurance, combined PAYE + freelance income, and Payments on Account.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-02',
    readingMinutes: 6,
    sections: [
      {
        id: 'profit-vs-trading-allowance',
        heading: '1. Taxable Profit vs the £1,000 Trading Allowance',
        paragraphs: [
          'You pay Income Tax and Class 4 National Insurance on your taxable self-employed profit—never on gross turnover. Sole traders can either deduct actual allowable business expenses (equipment, software, travel, business insurance, home-office share) OR claim the £1,000 Trading Allowance if total expenses are under £1,000.',
        ],
      },
      {
        id: 'class-4-and-class-2-rules',
        heading: '2. Class 4 NI Rates and Class 2 Treatment in 2026/27',
        paragraphs: [
          'Mandatory Class 2 National Insurance is abolished. If your self-employed profits are at or above the £7,105 Small Profits Threshold, your State Pension NI credit is recorded automatically at £0 cost. If profits are below £7,105, you can choose to pay voluntary Class 2 NI at £3.65 per week (£189.80/year for 52 weeks) to protect your contribution record.',
          'Class 4 National Insurance applies on annual profits at 6% between £12,570 and £50,270, and 2% above £50,270. Self-employed profits are never subject to employee Class 1 NI.',
        ],
        keyPoints: [
          'Class 4 NI: 6% (£12,570–£50,270) + 2% (>£50,270)',
          'Small Profits Threshold: £7,105 (automatic £0 NI credit)',
          'Voluntary Class 2 NI: £3.65/week when profit is under £7,105',
        ],
      },
      {
        id: 'side-hustle-and-payments-on-account',
        heading: '3. Combining PAYE Employment with Freelance Income',
        paragraphs: [
          'If you have both a PAYE salary and freelance profit, your PAYE job uses your Personal Allowance and basic-rate tax band first, so freelance profits sit in your higher marginal Income Tax band. However, Class 4 NI applies strictly to your self-employed profit.',
          'If your net Self Assessment bill exceeds £1,000 (and under 80% of total tax was collected at source via PAYE), HMRC adds Payments on Account—two 50% advance instalments toward next year’s tax due on 31 January and 31 July.',
        ],
      },
    ],
    relatedCalculatorIds: [
      'self-employed-tax',
      'sole-trader-tax',
      'self-assessment-tax',
      'national-insurance',
    ],
    officialSources: [
      { label: 'GOV.UK: Self-employed National Insurance rates', url: 'https://www.gov.uk/self-employed-national-insurance-rates' },
      { label: 'GOV.UK: Expenses if you’re self-employed', url: 'https://www.gov.uk/expenses-if-youre-self-employed' },
      { label: 'GOV.UK: Understand your Self Assessment tax bill', url: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account' },
    ],
  },
  {
    slug: 'uk-vat-registration-and-pricing-guide-2026-27',
    url: '/blog/uk-vat-registration-and-pricing-guide-2026-27/',
    categorySlug: 'tax-national-insurance',
    title: 'UK VAT Registration Threshold (£90,000) & Pricing Formulas',
    seoTitle: 'UK VAT Threshold £90,000 & Add/Remove VAT Formulas (2026/27) | My Work Calculators',
    metaDescription:
      'Learn the 2026/27 UK £90,000 VAT registration threshold, £88,000 deregistration limit, and exact formulas to add or remove 20% and 5% VAT.',
    excerpt:
      'When sole traders and small businesses must register for UK VAT, plus the exact arithmetic to extract 20% or 5% VAT from gross totals.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-02',
    readingMinutes: 4,
    sections: [
      {
        id: 'vat-thresholds-2026-27',
        heading: '1. The £90,000 Registration and £88,000 Deregistration Thresholds',
        paragraphs: [
          'For 2026/27, UK businesses must register for VAT if taxable turnover over any rolling 12-month period exceeds £90,000, or if you expect taxable turnover to exceed £90,000 in a single 30-day period. VAT-registered businesses can apply to deregister if taxable turnover falls below £88,000.',
        ],
      },
      {
        id: 'add-and-remove-vat-math',
        heading: '2. Exact Arithmetic for Adding and Removing 20% VAT',
        paragraphs: [
          'To add standard 20% VAT to a net invoice price, multiply net by 1.20 (for example, £1,000 × 1.20 = £1,200 gross, £200 VAT). To extract 20% VAT from a VAT-inclusive gross total, divide gross by 1.20 (£1,200 ÷ 1.20 = £1,000 net) and subtract net from gross (£200 VAT).',
          'A frequent pricing mistake is multiplying gross by 0.80, which incorrectly gives £960 instead of £1,000 because 20% is charged on the net price rather than the gross total.',
        ],
        keyPoints: [
          'Standard rate (20%): Gross = Net × 1.20 | Net = Gross ÷ 1.20',
          'Reduced rate (5%): Gross = Net × 1.05 | Net = Gross ÷ 1.05',
          'Registration threshold: £90,000 | Deregistration threshold: £88,000',
        ],
      },
    ],
    relatedCalculatorIds: ['vat', 'sole-trader-tax', 'self-employed-tax'],
    officialSources: [
      { label: 'GOV.UK: VAT rates', url: 'https://www.gov.uk/vat-rates' },
      { label: 'GOV.UK: Register for VAT', url: 'https://www.gov.uk/register-for-vat' },
    ],
  },
];

export function getBlogArticleBySlug(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}

export function getBlogArticlesByCategory(categorySlug: string): BlogArticle[] {
  return BLOG_ARTICLES.filter((article) => article.categorySlug === categorySlug);
}
