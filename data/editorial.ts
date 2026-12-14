export interface PrimaryAuthoritySource {
  name: string;
  scope: string;
  url: string;
}

export const EDITORIAL_REVIEW_PROFILE = {
  editorialUnitName: 'My Work Calculators UK Payroll & Tax Editorial Team',
  verificationDeskName: 'Statutory Rate & Calculation Verification Desk',
  verifiedForTaxYear: '2026/27',
  taxYearWindow: '6 April 2026 – 5 April 2027',
  lastVerifiedIso: '2026-12-14',
  lastVerifiedDisplay: '14 December 2026',
  verificationMethodSummary:
    'All tax bands, National Insurance thresholds, statutory payment caps, and pension limits are cross-checked against HMRC, GOV.UK, Scottish Parliament, NHS Employers, and ACAS publications, then verified through integer-pence Decimal.js arithmetic and automated test assertions.',
  reviewCadence:
    'Reviewed ahead of every UK tax year (6 April), following UK Autumn/Spring Fiscal Statements, and whenever HMRC or GOV.UK issues in-year statutory rate circulars.',
  correctionsPolicySummary:
    'If a new HMRC circular, Scottish rate update, or edge case is reported via our Contact page, the editorial team audits the underlying statutory rule and updates both the calculator engine and worked examples.',
  methodologyUrl: '/about/#verification-methodology' as const,
  standardsUrl: '/about/#editorial-standards' as const,
  correctionsUrl: '/contact/' as const,
  disclaimerUrl: '/disclaimer/' as const,
} as const;

export const PRIMARY_UK_AUTHORITIES: PrimaryAuthoritySource[] = [
  {
    name: 'HM Revenue & Customs (HMRC) / GOV.UK Income Tax & PAYE',
    scope: 'Personal Allowance (£12,570), £100k taper, rUK rates (20%/40%/45%), PAYE coding',
    url: 'https://www.gov.uk/income-tax-rates',
  },
  {
    name: 'Scottish Government & GOV.UK Scottish Income Tax',
    scope: 'Six-band Scottish Income Tax structure (19%–48%) and S-prefix tax codes',
    url: 'https://www.gov.uk/scottish-income-tax',
  },
  {
    name: 'HMRC National Insurance & Employer Thresholds (2026/27)',
    scope: 'Class 1 Employee (8%/2%), Employer NI (15% > £5,000), £10,500 Employment Allowance, Class 4/2/3',
    url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  },
  {
    name: 'GOV.UK Student Loans & Workplace Pensions',
    scope: 'Plans 1, 2, 4, 5 & Postgrad thresholds, auto-enrolment (£6,240–£50,270), £60k Annual Allowance',
    url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay',
  },
  {
    name: 'GOV.UK Statutory Pay, Minimum Wage & ACAS Guidance',
    scope: 'NLW (£12.71/hr), Day-1 SSP (£123.25/wk or 80%), SMP (£194.32/wk), 5.6-wk holiday, £751/wk redundancy',
    url: 'https://www.gov.uk/statutory-sick-pay',
  },
  {
    name: 'NHS Employers & NHSBSA / Teachers’ Pensions',
    scope: '2026/27 England Agenda for Change pay points, NHS Pension tiers, and TPS member contribution rates',
    url: 'https://www.nhsbsa.nhs.uk/member-hub/cost-being-scheme',
  },
];
