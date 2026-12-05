# My Work Calculators — Take Home Pay Calculator UK (2026/27)

Production-ready Next.js App Router application for calculating UK take-home pay, Income Tax (England, Wales, NI & Scotland), Employee Class 1 National Insurance, workplace pensions, and student loan repayments for the **2026/27 UK tax year (6 April 2026 – 5 April 2027)**.

## Environment Variables

Configure these in `.env.local` (or hosting environment):

- `NEXT_PUBLIC_SITE_URL` — Canonical site origin without a trailing slash (e.g. `https://myworkcalculators.co.uk`). Used by `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts`, canonical `<link>` tags, OpenGraph metadata, and JSON-LD URLs.
- `NEXT_PUBLIC_GA4_MEASUREMENT_ID`, `NEXT_PUBLIC_ADSENSE_CLIENT_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_CONTACT_EMAIL` — Optional analytics and Search Console settings.

## Updating Tax & Minimum Wage Rates Each April

All UK tax, National Insurance, student loan, and Teachers' Pension thresholds live in **`lib/tax/config.ts`** under `TAX_YEARS["2026-27"]`, and statutory hourly minimum wage rates live in **`lib/wage/config.ts`** under `MINIMUM_WAGE`.

1. Duplicate the `'2026-27'` entry in `TAX_YEARS` as `'2027-28'` (or update the active tax year key and `DEFAULT_TAX_YEAR`).
2. Update Personal Allowance, England/Wales/NI bands, Scottish Income Tax bands (against `gov.scot`), Class 1 Employee NI PT/UEL/rates (against HMRC Employer Thresholds), and Student Loan Plan 1/2/4/5/Postgraduate thresholds (against `gov.uk/repaying-your-student-loan`).
3. Update `MINIMUM_WAGE.current` and `MINIMUM_WAGE.upcoming` in `lib/wage/config.ts` against `gov.uk/national-minimum-wage-rates` each April (including the National Living Wage 21+, 18–20, Under 18, and Apprentice bands), verify statutory holiday rules (`STATUTORY_HOLIDAY_WEEKS` and `STATUTORY_HOLIDAY_CAP_DAYS`) against `gov.uk/holiday-entitlement-rights`, plus any new decimal rate slugs in `HOURLY_TO_ANNUAL_RATES`.
4. Update `effectiveFrom`, `effectiveTo`, and `lastUpdated`, then run `npm test` and update expected figures in `lib/tax/calc.test.ts` and `lib/wage/calc.test.ts` if statutory thresholds changed.

## Running Tests & Type Checks

```bash
npm test        # Runs Vitest unit tests in lib/tax/calc.test.ts, lib/wage/calc.test.ts, and tests/*.test.ts
npm run typecheck
npm run lint
npm run build
```

## Pre-Publish Verification Checklist

- Confirm `NEXT_PUBLIC_SITE_URL` is set to your live production domain in deployment settings.
- Cross-check all 2026/27 figures in `lib/tax/config.ts` and `lib/wage/config.ts` against official GOV.UK (`gov.uk/income-tax-rates`, `gov.uk/national-insurance-rates-letters`, `gov.uk/national-minimum-wage-rates`, `gov.uk/holiday-entitlement-rights`, `gov.uk/repaying-your-student-loan`) and Scottish Government (`gov.scot`) tables.
- Verify `/sitemap.xml`, `/robots.txt`, `/take-home-pay-calculator/opengraph-image`, `/hourly-wage-calculator/opengraph-image`, and `/part-time-salary-calculator/opengraph-image` return HTTP 200 in production.
- Verify `/take-home-pay-calculator/?salary=29250` and `/take-home-pay-calculator/?pay=18000&period=annual` pre-fill the annual gross salary input cleanly.
- Check `<link rel="canonical">` and Search Console structured data (`WebApplication`, `FAQPage`, `BreadcrumbList`) with Google Rich Results Test.
