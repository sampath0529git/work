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

export interface BlogCategoryGuide {
  slug: BlogArticle['categorySlug'];
  overviewParagraphs: string[];
  keyThresholds: string[];
  relatedCalculatorIds: string[];
  calculatorHubUrl: `/${string}/`;
  calculatorHubLabel: string;
}

export const BLOG_CATEGORY_GUIDES: Record<BlogArticle['categorySlug'], BlogCategoryGuide> = {
  'salary-pay': {
    slug: 'salary-pay',
    overviewParagraphs: [
      'UK PAYE take-home pay depends on more than your headline salary or hourly wage. Across the 2026/27 tax year (6 April 2026 to 5 April 2027), your net payslip reflects your Personal Allowance tax code (1257L or Scottish S1257L), regional Income Tax bands, per-period Class 1 Employee National Insurance, pension deduction method, and any active student loan plan.',
      'Our Salary and Pay guides unpack how each deduction interacts in plain English so employees, hourly shift workers, and part-time or term-time staff can verify payslips, check April 2026 National Living Wage compliance (£12.71/hr for age 21+), and compare full-time against pro-rata offers accurately.',
    ],
    keyThresholds: [
      'Standard Personal Allowance: £12,570/yr (1257L / S1257L), tapering £1 per £2 over £100,000',
      'Employee Class 1 NI (Cat A): 8% on £12,570–£50,270/yr, 2% above £50,270',
      'National Living Wage (from 1 April 2026): £12.71/hr (21+), £10.85/hr (18–20), £8.00/hr (<18/Apprentice)',
      'Student Loans (2026/27): Plan 1 £26,900 · Plan 2 £29,385 · Plan 4 £33,795 · Plan 5 £25,000 · Postgrad £21,000',
    ],
    relatedCalculatorIds: [
      'take-home-pay',
      'hourly-wage',
      'salary-to-hourly-rate',
      'part-time-salary',
    ],
    calculatorHubUrl: '/salary-pay-calculators/',
    calculatorHubLabel: 'Salary & Pay Calculators',
  },
  'tax-national-insurance': {
    slug: 'tax-national-insurance',
    overviewParagraphs: [
      'Understanding UK tax means distinguishing between devolved Income Tax rules and UK-wide National Insurance, dividends, and VAT rules. While Scotland sets six distinct Income Tax bands ranging from 19% Starter to 48% Top rate, National Insurance contributions, the £90,000 VAT threshold, and dividend tax rates are set by Westminster across all four UK nations.',
      'These guides walk through practical calculations for employees, hiring employers facing the 15% Employer Class 1 NI rate above £5,000 (with the £10,500 Employment Allowance), and VAT-registered businesses adding or extracting 20% and 5% VAT cleanly.',
    ],
    keyThresholds: [
      'rUK Income Tax: 20% (£12,571–£50,270), 40% (£50,271–£125,140), 45% (>£125,140)',
      'Scottish Income Tax: 19%, 20%, 21%, 42% (from £43,663), 45% (from £75,001), 48% (>£125,140)',
      'Employer Class 1 NI: 15% above £5,000/yr Secondary Threshold · £10,500 Employment Allowance',
      'VAT (2026/27): £90,000 registration / £88,000 deregistration · 20% standard (÷ 1.20) & 5% reduced',
    ],
    relatedCalculatorIds: ['national-insurance', 'employer-ni', 'employment-cost', 'vat'],
    calculatorHubUrl: '/tax-calculators/',
    calculatorHubLabel: 'Tax & National Insurance Calculators',
  },
  'pensions-retirement': {
    slug: 'pensions-retirement',
    overviewParagraphs: [
      'Workplace and personal pensions deliver generous UK tax advantages, but small differences in scheme structure—Salary Sacrifice, Net Pay, or Relief at Source—change both your immediate payslip and whether you need to reclaim higher-rate tax relief from HMRC.',
      'Explore our 2026/27 pension guides for side-by-side comparisons of pension salary sacrifice versus electric vehicle (EV) BIK schemes, auto-enrolment qualifying earnings (£6,240–£50,270), the £60,000 Annual Allowance, and sustainable retirement drawdown rules.',
    ],
    keyThresholds: [
      'Auto-enrolment minimum: 8% total (5% employee incl. relief + 3% employer) on £6,240–£50,270',
      'Annual Allowance: £60,000/yr gross (100% of relevant UK earnings cap; £10,000 MPAA if accessed flexibly)',
      'Lump Sum Allowance (PCLS cap): £268,275 tax-free cash maximum unless protected',
      'Zero-emission EV BIK rate (2026/27): 4% of P11D list price',
    ],
    relatedCalculatorIds: [
      'salary-sacrifice',
      'workplace-pension',
      'pension-tax-relief',
      'pension-drawdown',
    ],
    calculatorHubUrl: '/pension-calculators/',
    calculatorHubLabel: 'Pension Calculators',
  },
  'employment-rights': {
    slug: 'employment-rights',
    overviewParagraphs: [
      'UK statutory employment pay and leave entitlements follow strict legal minimums enforced by HMRC, DBT, and ACAS. From 6 April 2026, major Employment Rights Act 2025 reforms reshaped Statutory Sick Pay by removing the three waiting days and abolishing the Lower Earnings Limit so eligible staff receive SSP from Day 1.',
      'Our employment rights guides explain 5.6-week statutory holiday pro-rating, 12.07% irregular-hours accrual, the new Day-1 SSP formula (£123.25/week or 80% of earnings), 39-week Statutory Maternity Pay phases, and statutory redundancy caps in Great Britain and Northern Ireland.',
    ],
    keyThresholds: [
      'Statutory Annual Leave: 5.6 weeks/yr (28 days FT cap) · 12.07% accrual for irregular-hours workers',
      'Statutory Sick Pay (from 6 April 2026): Day-1 entitlement · lower of £123.25/wk or 80% of AWE (up to 28 wks)',
      'Statutory Maternity Pay: 6 wks at 90% AWE + up to 33 wks at £194.32/wk (£129/wk LEL)',
      'Statutory Redundancy cap: £751/wk GB (£22,530 max) · £783/wk NI (£23,490 max) · £30,000 tax-free',
    ],
    relatedCalculatorIds: ['annual-leave', 'statutory-sick-pay', 'maternity-pay', 'redundancy'],
    calculatorHubUrl: '/employment-calculators/',
    calculatorHubLabel: 'Employment & Statutory Pay Calculators',
  },
  'self-employment': {
    slug: 'self-employment',
    overviewParagraphs: [
      'Running a sole trader business or working as a freelancer shifts responsibility for calculating Income Tax, Class 4 National Insurance, and Student Loan deductions directly onto your Self Assessment return. Knowing the difference between gross turnover and taxable profit prevents over- or under-saving for 31 January and 31 July HMRC deadlines.',
      'These guides cover the £1,000 Trading Allowance, allowable expenses, 6%/2% Class 4 NI alongside voluntary Class 2 NI credits, combining PAYE employment with side-hustle profit, and how 2026/27 Making Tax Digital thresholds affect sole traders.',
    ],
    keyThresholds: [
      'Trading Allowance: £1,000/yr tax-free allowance (alternative to claiming actual allowable expenses)',
      'Class 4 National Insurance: 6% on profits £12,570–£50,270, plus 2% above £50,270',
      'Class 2 Small Profits Threshold: £7,105 (automatic £0 credit; £3.65/wk voluntary below threshold)',
      'Payments on Account: triggered when Self Assessment Income Tax + Class 4 NI exceeds £1,000 (and <80% PAYE)',
    ],
    relatedCalculatorIds: [
      'self-employed-tax',
      'sole-trader-tax',
      'self-assessment-tax',
      'freelance-tax',
    ],
    calculatorHubUrl: '/self-employment-calculators/',
    calculatorHubLabel: 'Self-Employment Calculators',
  },
};

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'how-uk-take-home-pay-is-calculated-2026-27',
    url: '/blog/how-uk-take-home-pay-is-calculated-2026-27/',
    categorySlug: 'salary-pay',
    title: 'How UK Take-Home Pay Is Calculated in 2026/27',
    seoTitle: 'How UK Take-Home Pay Is Calculated (2026/27 Guide)',
    metaDescription:
      'Step-by-step guide to UK payslips in 2026/27: PAYE tax codes, Personal Allowance tapering, Class 1 NI, pension methods, and student loan repayments.',
    excerpt:
      'A clear payslip walkthrough covering the £12,570 Personal Allowance, rUK vs Scottish Income Tax bands, 8% Class 1 National Insurance, pensions, and student loans.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-14',
    readingMinutes: 7,
    sections: [
      {
        id: 'tax-codes-and-personal-allowance',
        heading: '1. Tax Codes and the £12,570 Personal Allowance',
        paragraphs: [
          'For most UK employees during the 2026/27 tax year (6 April 2026 to 5 April 2027), payroll starts with your PAYE tax code—typically 1257L in England, Wales, and Northern Ireland, or S1257L in Scotland. The digits 1257 represent £12,570 of annual tax-free Personal Allowance, spread evenly across 12 monthly or 52 weekly pay periods on a cumulative basis.',
          'High earners face a steep marginal adjustment: once Adjusted Net Income rises above £100,000, your Personal Allowance shrinks by £1 for every £2 earned over £100,000 until it reaches £0 at £125,140. This creates an effective 60% marginal Income Tax rate in rUK (or 67.5% in Scotland) inside that band. Meanwhile, flat-rate or non-standard codes such as BR (20%), D0 (40%), 0T (£0 allowance), or K codes (for untaxed benefits such as a company car) override standard allowance calculations.',
        ],
        keyPoints: [
          '1257L / S1257L: £12,570 standard Personal Allowance (£1,047.50/month)',
          '£100,000–£125,140: £1-per-£2 Personal Allowance taper (effective 60% rUK Income Tax rate)',
          'Second jobs commonly carry BR (20% flat) or 0T codes to avoid double-counting your £12,570 allowance',
        ],
      },
      {
        id: 'income-tax-and-national-insurance',
        heading: '2. Income Tax vs Class 1 Employee National Insurance',
        paragraphs: [
          'After subtracting your tax-free Personal Allowance (and any pre-tax pension deductions), England, Wales, and Northern Ireland taxpayers pay 20% Basic rate tax on the next £37,700 (up to £50,270 total income on 1257L), 40% Higher rate from £50,271 to £125,140, and 45% Additional rate above £125,140. Scottish residents pay across six devolved bands ranging from 19% Starter to 48% Top rate.',
          'Employee Class 1 National Insurance (Category A) works very differently. First, NI is non-cumulative—meaning each monthly or weekly payslip is assessed independently on earnings in that pay period rather than averaged across the whole tax year. Second, NI rates are identical across every UK nation: 8% on earnings between £12,570 and £50,270/year (£1,048–£4,189/month) and 2% on earnings above £50,270.',
        ],
      },
      {
        id: 'pensions-and-student-loans',
        heading: '3. Pension Methods and Student Loan Repayments',
        paragraphs: [
          'Your pension scheme’s deduction mechanism directly changes both Income Tax and Class 1 NI. Under Salary Sacrifice, your contractual gross pay drops before any tax, Employee NI, or student loan deduction runs—saving 28% for basic-rate rUK taxpayers or 42% for higher-rate taxpayers (plus 9% if repaying an undergraduate student loan). Under Net Pay schemes (such as the NHS Pension and Teachers’ Pension), contributions come off before Income Tax only, leaving NI and student loans based on full gross pay.',
          'Under Relief at Source workplace pensions (used by providers like NEST), 80% of the employee contribution leaves your net post-tax pay and the provider claims 20% basic-rate tax relief from HMRC directly into your pension pot; higher-rate and Scottish Intermediate/Higher earners must reclaim the remaining relief separately. Separately, Student Loans deduct 9% above verified 2026/27 plan thresholds—Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 (£33,795), and Plan 5 (£25,000)—plus 6% above £21,000 for Postgraduate Loans.',
        ],
      },
      {
        id: 'worked-payslip-example',
        heading: '4. Worked Example: £45,000 Salary on a Monthly 2026/27 Payslip',
        paragraphs: [
          'Take an England employee earning £45,000/year (£3,750.00/month gross) on tax code 1257L contributing 5% via a Net Pay workplace pension (£2,250/year or £187.50/month) with a Plan 2 student loan. Taxable pay drops from £45,000 to £42,750, leaving £30,180 above the £12,570 Personal Allowance taxed at 20% (£6,036.00/year or £503.00/month Income Tax).',
          'Because Net Pay does not reduce NI or student loan earnings, Class 1 Employee NI is charged at 8% on £45,000 minus £12,570 (£2,594.40/year or £216.20/month), and Plan 2 Student Loan deducts 9% above £29,385 (£1,405.00/year floored, or £117.08/month). Subtracting all deductions leaves £32,714.60 annual take-home pay—or £2,726.22 landed in your bank account each month.',
        ],
        keyPoints: [
          'Gross monthly salary: £3,750.00 | Net Pay pension (5%): -£187.50',
          'Income Tax (20% after £12,570 allowance): -£503.00/month',
          'Class 1 Employee NI (8%): -£216.20/month | Plan 2 Student Loan (9%): -£117.08/month',
          'Final net monthly take-home pay: £2,726.22',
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
    seoTitle: 'Scottish vs rUK Income Tax & Employer NI (2026/27)',
    metaDescription:
      'Compare 2026/27 Scottish six-band Income Tax (19%–48%) against rUK rates (20%/40%/45%), plus UK-wide Class 1 and Employer NI rules.',
    excerpt:
      'Understand exactly where Scottish Income Tax diverges from England, Wales, and Northern Ireland—and which UK taxes stay identical everywhere.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-14',
    readingMinutes: 6,
    sections: [
      {
        id: 'scottish-six-bands',
        heading: '1. The Six Scottish Income Tax Bands for 2026/27',
        paragraphs: [
          'Anyone whose main home is in Scotland for the greater part of the tax year is classed as a Scottish taxpayer and receives an S-prefixed PAYE code such as S1257L. Scottish Income Tax applies to non-savings, non-dividend income—principally PAYE wages, bonuses, self-employed trading profits, rental profits, and taxable pension income.',
          'After the UK-wide £12,570 Personal Allowance, Scotland splits taxable income across six bands in 2026/27: Starter 19% (£12,571–£16,537), Basic 20% (£16,538–£29,526), Intermediate 21% (£29,527–£43,662), Higher 42% (£43,663–£75,000), Advanced 45% (£75,001–£125,140), and Top 48% above £125,140.',
        ],
        keyPoints: [
          'Starter (19%) & Basic (20%) apply up to £29,526 on S1257L',
          'Intermediate (21%) spans £29,527–£43,662 (1% higher than rUK Basic rate)',
          'Higher rate (42%) starts at £43,663 in Scotland vs 40% at £50,271 in England, Wales & NI',
          'Advanced (45%) begins at £75,001 and Top (48%) applies above £125,140',
        ],
      },
      {
        id: 'effective-tax-comparison',
        heading: '2. How Much Difference Does Living in Scotland Make?',
        paragraphs: [
          'Thanks to the 19% Starter band, Scottish earners on salaries under roughly £33,500 pay fractionally less Income Tax than someone earning the exact same salary in England, Wales, or Northern Ireland (a maximum saving of around £39.67/year on Starter band earnings). However, once earnings enter the 21% Intermediate band above £29,526 and particularly the 42% Higher band above £43,662, Scottish Income Tax exceeds rUK tax noticeably.',
          'Consider a £60,000 salary with no pension deductions on a standard 1257L / S1257L tax code: in England, Income Tax equals £11,432.00/year, whereas in Scotland Income Tax reaches £13,187.84/year—a difference of £1,755.84/year (£146.32/month). Notice also that between £43,663 and £50,270, Scottish employees pay both 42% Income Tax and 8% Employee National Insurance—creating a combined 50% marginal deduction rate (or 59% with an undergraduate student loan) before NI drops to 2% above £50,270.',
        ],
      },
      {
        id: 'reserved-uk-wide-taxes',
        heading: '3. National Insurance, Dividends & Employer NI Stay UK-Wide',
        paragraphs: [
          'National Insurance is reserved to Westminster, so Class 1 Employee NI (8% from £12,570 to £50,270 and 2% above), Class 4 Self-Employed NI (6% and 2%), and Employer Secondary NI (15% above the £5,000 annual Secondary Threshold, paired with the £10,500 Employment Allowance) apply identically across Scotland, England, Wales, and Northern Ireland.',
          'Likewise, savings interest allowances and 2026/27 dividend tax rates (10.75% basic, 35.75% higher, and 39.35% additional above the £500 Dividend Allowance) always follow UK-wide rUK bands—even for Scottish-resident company directors extracting profits via dividends.',
        ],
      },
      {
        id: 'pension-relief-for-scottish-taxpayers',
        heading: '4. Pension Relief & S-Code Checks for Moving Workers',
        paragraphs: [
          'Scottish taxpayers paying 21%, 42%, 45%, or 48% Income Tax who contribute to a Relief at Source personal pension or SIPP still only receive 20% automatic top-up from their provider. Claiming the extra 1% (Intermediate), 22% (Higher), 25% (Advanced), or 28% (Top) relief from HMRC makes pension saving particularly rewarding in Scotland—and Salary Sacrifice inside the £43,663–£50,270 window saves an immediate 50% combined Income Tax and NI.',
          'If you move into or out of Scotland mid-year, HMRC applies Scottish or rUK status based on where your main residence sits for the majority of the 6 April to 5 April tax year rather than splitting a single tax year into two residency periods.',
        ],
      },
    ],
    relatedCalculatorIds: ['take-home-pay', 'national-insurance', 'employer-ni', 'employment-cost'],
    officialSources: [
      { label: 'GOV.UK: Scottish Income Tax rates and bands', url: 'https://www.gov.uk/scottish-income-tax' },
      { label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027', url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027' },
      { label: 'GOV.UK: Work out if you pay Scottish Income Tax', url: 'https://www.gov.uk/scottish-income-tax/how-it-works' },
    ],
  },
  {
    slug: 'salary-sacrifice-pension-vs-ev-2026-27',
    url: '/blog/salary-sacrifice-pension-vs-ev-2026-27/',
    categorySlug: 'pensions-retirement',
    title: 'Salary Sacrifice Pensions vs EV Car Schemes Explained (2026/27)',
    seoTitle: 'Salary Sacrifice Pension & EV Car Schemes (2026/27)',
    metaDescription:
      'Compare pension salary sacrifice, Net Pay, Relief at Source, and 2026/27 4% electric vehicle Benefit-in-Kind tax savings.',
    excerpt:
      'How contractual salary sacrifice cuts both Income Tax and Class 1 National Insurance, plus how the 2026/27 4% EV BIK charge works.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-14',
    readingMinutes: 6,
    sections: [
      {
        id: 'why-salary-sacrifice-saves-ni',
        heading: '1. Why Salary Sacrifice Saves Both Tax and National Insurance',
        paragraphs: [
          'Under a valid salary sacrifice arrangement, you sign an amendment to your employment contract trading part of your gross cash salary for a direct employer benefit—typically extra workplace pension contributions or an electric vehicle lease. Because your reduced contractual gross pay becomes your official earnings before payroll deductions run, you save both Income Tax and Employee Class 1 National Insurance.',
          'In 2026/27, basic-rate rest-of-UK employees save 28% (20% Income Tax plus 8% NI) and higher-rate employees save 42% (40% Income Tax plus 2% NI) on sacrificed pension amounts. Better yet, employers save 15% Secondary Employer NI above £5,000 on every sacrificed pound and often pass half or all of that saving into your pension pot as a bonus employer uplift.',
        ],
        keyPoints: [
          'Basic-rate rUK taxpayer saves 28% (20% Income Tax + 8% NI) via pension salary sacrifice',
          'Higher-rate rUK taxpayer saves 42% (40% Income Tax + 2% NI)',
          'Employers save 15% Secondary Class 1 NI on sacrificed sums above £5,000/yr',
        ],
      },
      {
        id: 'ev-bik-2026-27',
        heading: '2. Zero-Emission Electric Vehicle (EV) Schemes in 2026/27',
        paragraphs: [
          'Electric vehicle salary sacrifice schemes deduct the gross lease cost (typically covering insurance, servicing, road tax, and tyres) from salary before Income Tax and Employee NI—except HMRC taxes the car as a Benefit-in-Kind (BIK) based on the vehicle’s P11D list price multiplied by the official zero-emission EV BIK rate of 4% for 2026/27.',
          'For example, on a £40,000 P11D electric car with a £600/month (£7,200/year) gross lease cost, the taxable BIK value is 4% × £40,000 = £1,600/year. A 40% higher-rate rUK taxpayer saves 42% on the £7,200 lease (£3,024/year) while paying 40% tax on the £1,600 BIK (£640/year)—reducing the true net out-of-pocket lease cost to £4,816/year (£401.33/month). Note that Class 1A Employer NI (15%) also applies on the £1,600 BIK value for the employer.',
        ],
      },
      {
        id: 'net-pay-vs-relief-at-source',
        heading: '3. Salary Sacrifice vs Relief at Source vs Net Pay',
        paragraphs: [
          'Standard Net Pay workplace pensions deduct contributions before Income Tax (so higher-rate relief happens automatically on your payslip), while Relief at Source schemes take contributions from net pay and add 20% basic-rate relief inside the pension pot (requiring higher earners and Scottish 21%–48% taxpayers to claim extra relief from HMRC).',
          'Neither Net Pay nor Relief at Source saves National Insurance or reduces Student Loan deductions—whereas contractual Salary Sacrifice cuts Income Tax, Class 1 NI, and Student Loan deductions (9% or 15% with a Postgraduate Loan) simultaneously, and restores the £12,570 Personal Allowance for earners trapped in the £100,000–£125,140 taper zone.',
        ],
      },
      {
        id: 'minimum-wage-and-statutory-limits',
        heading: '4. National Living Wage Checks & Contractual Trade-Offs',
        paragraphs: [
          'UK law strictly prohibits salary sacrifice deductions from pulling your remaining cash hourly pay below the National Living Wage (£12.71/hour for workers aged 21+ from 1 April 2026) in any pay period. Lower-paid or part-time employees close to the threshold should check their minimum wage headroom before agreeing to fixed-pound deductions.',
          'Because salary sacrifice lowers your contractual salary, check whether your employer bases mortgage reference letters, life insurance, and pay reviews on your pre-sacrifice notional salary—and bear in mind that Statutory Maternity Pay is assessed on post-sacrifice earnings during the 8-week qualifying period.',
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
    seoTitle: 'UK Annual Leave, SSP & SMP Rules Guide (2026/27)',
    metaDescription:
      'Understand UK statutory annual leave (5.6 weeks / 12.07%), April 2026 day-1 Statutory Sick Pay (£123.25/wk or 80%), SMP, and redundancy caps.',
    excerpt:
      'Key 2026/27 UK statutory employment rules including the April 2026 Statutory Sick Pay day-1 reform, holiday pro-rating, SMP, and redundancy caps.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-14',
    readingMinutes: 6,
    sections: [
      {
        id: 'statutory-annual-leave',
        heading: '1. Statutory Annual Leave and Irregular-Hours Accrual',
        paragraphs: [
          'Almost all UK workers are legally entitled to 5.6 weeks of paid statutory annual leave per leave year, capped at 28 days for someone working five or six days a week. Part-time employees receive the exact same 5.6 weeks pro-rated to their schedule—so a 3-day/week employee gets 3 × 5.6 = 16.8 days (or 22.5 hrs × 5.6 = 126 hours), including a fair pro-rata share of bank holidays.',
          'For irregular-hours and part-year workers whose leave years started on or after 1 April 2024, statutory holiday accrues at 12.07% of hours worked in each pay period (calculated as 5.6 ÷ [52 − 5.6]), and employers may either pay holiday when taken or pay rolled-up holiday pay as a transparent 12.07% uplift on each payslip. Mid-year starters and leavers receive leave prorated strictly by calendar days employed.',
        ],
      },
      {
        id: 'april-2026-ssp-reform',
        heading: '2. Statutory Sick Pay (SSP) Reforms Effective 6 April 2026',
        paragraphs: [
          'The 2026/27 tax year marks a major overhaul of UK Statutory Sick Pay under the Employment Rights Act reforms effective 6 April 2026. First, the three unpaid waiting days are abolished—meaning eligible employees receive SSP from Day 1 of sickness absence rather than waiting until Day 4. Second, the Lower Earnings Limit (£125/week previously) is removed so part-time and lower-paid employees qualify regardless of weekly earnings.',
          'The weekly SSP rate for 2026/27 is the lower of £123.25 per week or 80% of the employee’s Average Weekly Earnings (AWE), divided equally across normal qualifying days (for example, £24.65/day on a 5-day qualifying schedule) for up to 28 weeks across single or linked spells separated by 8 weeks or less.',
        ],
        keyPoints: [
          'Waiting days from 6 April 2026: 0 days (payable from Day 1 of sickness)',
          'Weekly SSP rate: £123.25/week or 80% of AWE, whichever is lower',
          'Lower Earnings Limit abolished for SSP eligibility from 6 April 2026',
        ],
      },
      {
        id: 'statutory-maternity-pay-2026-27',
        heading: '3. Statutory Maternity Pay (SMP) Two-Phase Calculation',
        paragraphs: [
          'Statutory Maternity Pay (SMP) in 2026/27 remains payable for up to 39 weeks (within 52 weeks of Statutory Maternity Leave) where an employee has at least 26 weeks of continuous service into the Qualifying Week (15th week before the baby is due) and earns at least the £129.00/week Lower Earnings Limit across the 8-week assessment window.',
          'Weeks 1 to 6 pay 90% of Average Weekly Earnings with no weekly cap, while Weeks 7 to 39 pay £194.32/week (or 90% of AWE if lower). Keep in mind that while SSP no longer has an earnings floor from April 2026, SMP continues to require £129.00/week Average Weekly Earnings—workers earning below £129/week should check Maternity Allowance via GOV.UK.',
        ],
      },
      {
        id: 'statutory-redundancy-caps-2026-27',
        heading: '4. Statutory Redundancy Pay Age Multipliers & Regional Caps',
        paragraphs: [
          'Employees with 2 or more complete years of continuous service who are made redundant qualify for statutory redundancy pay calculated backwards over up to 20 complete years of service: 0.5 week’s pay for each year aged under 22, 1.0 week’s pay aged 22–40, and 1.5 weeks’ pay aged 41 or over.',
          'For 2026/27, average weekly pay (measured over the 12 complete weeks before notice) is capped at £751/week in England, Wales, and Scotland (£22,530 maximum statutory payout) and £783/week in Northern Ireland (£23,490 maximum payout). Genuine statutory or contractual redundancy compensation up to £30,000 is exempt from Income Tax and NI, whereas Payment in Lieu of Notice (PILON) and unused holiday pay are taxed as normal earnings.',
        ],
      },
    ],
    relatedCalculatorIds: ['annual-leave', 'statutory-sick-pay', 'maternity-pay', 'redundancy'],
    officialSources: [
      { label: 'GOV.UK: Holiday entitlement rights', url: 'https://www.gov.uk/holiday-entitlement-rights' },
      { label: 'GOV.UK: Statutory Sick Pay (SSP)', url: 'https://www.gov.uk/statutory-sick-pay' },
      { label: 'GOV.UK: Statutory Maternity Pay and Leave', url: 'https://www.gov.uk/maternity-pay-leave/pay' },
      { label: 'GOV.UK: Statutory redundancy pay', url: 'https://www.gov.uk/redundancy-your-rights/redundancy-pay' },
    ],
  },
  {
    slug: 'self-employed-tax-class-4-ni-guide-2026-27',
    url: '/blog/self-employed-tax-class-4-ni-guide-2026-27/',
    categorySlug: 'self-employment',
    title: 'Self-Employed Tax, Class 4 NI & Self Assessment in 2026/27',
    seoTitle: 'Self-Employed Tax & Class 4 NI Guide (2026/27)',
    metaDescription:
      'Complete 2026/27 UK sole trader and freelancer tax guide: £1,000 trading allowance, 6%/2% Class 4 NI, voluntary Class 2, and Payments on Account.',
    excerpt:
      'How sole traders and freelancers calculate taxable profit, Class 4 National Insurance, combined PAYE + freelance income, and Payments on Account.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-14',
    readingMinutes: 7,
    sections: [
      {
        id: 'profit-vs-trading-allowance',
        heading: '1. Taxable Profit vs the £1,000 Trading Allowance',
        paragraphs: [
          'Sole traders and unincorporated freelancers never pay Income Tax or National Insurance on gross business turnover—you are taxed strictly on taxable profit. Starting from your total invoiced receipts for the tax year, you deduct allowable business expenses incurred wholly and exclusively for trade (such as business software, tools, professional insurance, travel, marketing, and a proportion of home-office costs).',
          'If your total annual business costs are under £1,000, HMRC lets you claim the flat £1,000 Trading Allowance instead of itemising actual expenses (meaning side-hustle gross trading income up to £1,000 is usually tax-free and does not require a Self Assessment return on its own). Note that you cannot claim both the £1,000 Trading Allowance and actual expenses in the same tax year.',
        ],
      },
      {
        id: 'class-4-and-class-2-rules',
        heading: '2. Class 4 NI Rates and Class 2 Treatment in 2026/27',
        paragraphs: [
          'Self-employed profits are never subject to Class 1 Employee National Insurance. Instead, mandatory Class 2 NI has been abolished, and sole traders pay Class 4 National Insurance on annual taxable profits above £12,570 at 6% between £12,570 and £50,270, plus 2% on profits above £50,270.',
          'State Pension entitlement rules remain generous: if your annual self-employed profits are £7,105 or more (the Small Profits Threshold), you earn an automatic qualifying National Insurance year for your State Pension at £0 cost. If profits fall below £7,105, you can still opt in to pay voluntary Class 2 NI at £3.65/week (£189.80/year for 52 weeks) via Self Assessment to avoid gaps in your NI record.',
        ],
        keyPoints: [
          'Class 4 NI: 6% on profit £12,570–£50,270 + 2% above £50,270',
          'Small Profits Threshold: £7,105 (automatic £0 State Pension credit)',
          'Voluntary Class 2 NI: £3.65/week when taxable profits fall below £7,105',
        ],
      },
      {
        id: 'side-hustle-and-payments-on-account',
        heading: '3. Combining PAYE Employment with Freelance Income',
        paragraphs: [
          'Many UK workers hold a salaried PAYE day job alongside freelance consulting or self-employed sales. In that scenario, HMRC combines your PAYE salary and self-employed taxable profit to determine your marginal Income Tax band (20%/40%/45% in rUK, or Scottish bands) and Student Loan obligation, then credits the PAYE Income Tax and student loan payments already deducted by your employer.',
          'Importantly, Class 4 National Insurance only charges on your self-employed profit, never on your PAYE salary (even if your PAYE job already crossed £50,270—because Class 1 and Class 4 thresholds apply separately unless an annual maximum deferment limit applies). For example, someone earning £35,000 via PAYE plus £15,000 taxable freelance profit pays 20% Income Tax (£3,000) plus 6% Class 4 NI on £15,000 minus £12,570 (£145.80) through Self Assessment.',
        ],
      },
      {
        id: 'payments-on-account-and-mtd',
        heading: '4. Payments on Account, Deadlines & Making Tax Digital',
        paragraphs: [
          'Unless more than 80% of your total tax was collected at source via PAYE or your Self Assessment tax and Class 4 NI bill is £1,000 or less, HMRC triggers Payments on Account. On 31 January following the tax year end, you pay 100% of your Balancing Payment plus an extra 50% advance towards the following year, followed by a second 50% instalment on 31 July. Budgeting 25%–35% of profit into a separate tax reserve account prevents first-year cash-flow shocks.',
          'For turnover planning, remember two key thresholds in 2026/27: compulsory VAT registration triggers once rolling 12-month taxable turnover passes £90,000, and Making Tax Digital (MTD) for Income Tax mandates digital quarterly updates from 6 April 2026 for sole traders and landlords with combined qualifying gross income above £50,000.',
        ],
      },
    ],
    relatedCalculatorIds: [
      'self-employed-tax',
      'sole-trader-tax',
      'self-assessment-tax',
      'freelance-tax',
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
    seoTitle: 'UK VAT £90,000 Threshold & Pricing Guide (2026/27)',
    metaDescription:
      'Learn the 2026/27 UK £90,000 VAT registration threshold, £88,000 deregistration limit, and exact formulas to add or remove 20% and 5% VAT.',
    excerpt:
      'When sole traders and small businesses must register for UK VAT, plus the exact arithmetic to extract 20% or 5% VAT from gross totals.',
    publishedAt: '2026-04-06',
    lastReviewed: '2026-12-14',
    readingMinutes: 5,
    sections: [
      {
        id: 'vat-thresholds-2026-27',
        heading: '1. The £90,000 Registration and £88,000 Deregistration Thresholds',
        paragraphs: [
          'For the 2026/27 tax year, UK businesses and sole traders must register for VAT with HMRC if their VAT-taxable turnover exceeds £90,000 over any rolling 12-month period (not just the calendar or tax year), or if they expect taxable turnover to exceed £90,000 in the next 30 days alone.',
          'Once registered, you can apply to deregister only if your expected taxable turnover over the next 12 months falls below £88,000. Keep in mind that turnover—gross sales before subtracting business expenses—is tested rather than taxable profit, and both standard-rated (20%), reduced-rate (5%), and zero-rated (0%) supplies count towards the £90,000 threshold (while VAT-exempt sales do not).',
        ],
      },
      {
        id: 'add-and-remove-vat-math',
        heading: '2. Exact Arithmetic for Adding and Removing 20% VAT',
        paragraphs: [
          'To add standard 20% VAT onto a net (VAT-exclusive) invoice figure, multiply the net price by 1.20. For example, £1,000.00 net × 1.20 equals £1,200.00 gross, with £200.00 VAT payable to HMRC. For 5% reduced-rate supplies (such as domestic fuel or eligible home energy installations), multiply net by 1.05.',
          'When removing 20% VAT from a VAT-inclusive gross receipt, divide the gross amount by 1.20 (£1,200.00 ÷ 1.20 = £1,000.00 net, meaning £200.00 VAT—also known as the 1/6 VAT fraction). A classic pricing error is multiplying the gross figure by 0.80, which gives £960.00 and understates net revenue by £40.00 per £1,200 gross because 20% applies to the net price rather than the gross total.',
        ],
        keyPoints: [
          'Standard rate (20%): Gross = Net × 1.20 | Net = Gross ÷ 1.20 | VAT = Gross ÷ 6',
          'Reduced rate (5%): Gross = Net × 1.05 | Net = Gross ÷ 1.05 | VAT = Gross ÷ 21',
          'Registration threshold: £90,000 rolling 12 months | Deregistration threshold: £88,000',
        ],
      },
      {
        id: 'flat-rate-vs-standard-vat',
        heading: '3. Flat Rate Scheme vs Standard VAT Accounting',
        paragraphs: [
          'Smaller VAT-registered businesses with expected VAT-exclusive taxable turnover of £150,000 or less can join the VAT Flat Rate Scheme (leaving only once VAT-inclusive turnover exceeds £230,000). Rather than reclaiming input VAT on every supplier receipt, you pay HMRC a fixed industry percentage applied to your VAT-inclusive gross turnover (receiving a 1% discount during your first year of VAT registration).',
          'However, watch out for HMRC’s "limited cost trader" rule: if your annual VAT-inclusive spending on relevant goods is under 2% of turnover (or under £1,000/year), you must apply a flat rate of 16.5% on gross turnover—meaning consultants and software freelancers with minimal physical stock often keep more cash under standard 20% VAT accounting where input VAT on laptops, software, and accountants is reclaimed in full.',
        ],
      },
      {
        id: 'margin-scheme-and-record-keeping',
        heading: '4. Second-Hand Margin Scheme & Making Tax Digital Compliance',
        paragraphs: [
          'Businesses buying and selling eligible second-hand goods, antiques, works of art, or used vehicles from non-VAT-registered private individuals can use the VAT Margin Scheme. Instead of charging 20% VAT on the full selling price, you account for 1/6 (16.67%) of your gross profit margin (Selling Price minus Purchase Price)—keeping retail resale prices competitive.',
          'Every VAT-registered UK business must maintain digital records and submit VAT returns through Making Tax Digital (MTD) compatible software, checking rolling 12-month turnover monthly so registration deadlines (30 days from the end of the month you crossed £90,000) are never missed.',
        ],
      },
    ],
    relatedCalculatorIds: ['vat', 'sole-trader-tax', 'self-employed-tax'],
    officialSources: [
      { label: 'GOV.UK: VAT rates', url: 'https://www.gov.uk/vat-rates' },
      { label: 'GOV.UK: Register for VAT', url: 'https://www.gov.uk/register-for-vat' },
      { label: 'GOV.UK: VAT Flat Rate Scheme', url: 'https://www.gov.uk/vat-flat-rate-scheme' },
    ],
  },
];

export function getBlogArticleBySlug(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}

export function getBlogArticlesByCategory(categorySlug: string): BlogArticle[] {
  return BLOG_ARTICLES.filter((article) => article.categorySlug === categorySlug);
}
