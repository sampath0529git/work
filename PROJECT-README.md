# My Work Calculators (`myworkcalculators.co.uk`)

Production-ready UK employment, salary, tax, pension, and self-employed calculator website built with **Next.js 15 (App Router)**, **React 19**, **TypeScript (strict)**, **Tailwind CSS v4**, **Decimal.js**, and **Zod**, configured for the **2026/27 UK tax year (6 April 2026 – 5 April 2027)**.

---

## 1. Completed Build Scope (Phases 1–7)

- **Core & Directory:** Homepage (`/`), Searchable Calculators Directory (`/calculators/` with live search + `noindex` query URL canonicalisation), and custom `404` (`app/not-found.tsx`).
- **5 Category Hubs:** `/salary-pay-calculators/`, `/tax-calculators/`, `/pension-calculators/`, `/employment-calculators/`, `/self-employment-calculators/`.
- **22 UK Calculator Pages:**
  - *Salary & Pay (6):* Take-Home Pay (with Teachers' Pension Scheme section), Hourly Wage, Salary to Hourly Rate, Part-Time Salary, Overtime Pay, Student Loan Repayment.
  - *Tax & NI (7):* Self-Employed Tax (with Freelance Tax section), Sole Trader Tax, Self Assessment Tax, VAT (20% / 5% / custom), National Insurance (Class 1 vs Class 4/2 separated), Employer NI (15% > £5,000 ST, Categories A/M/H/V, £10,500 Employment Allowance), Employment Cost.
  - *Pensions (4):* Salary Sacrifice (Pension & 4% EV BIK), Workplace Pension, Pension Tax Relief, Pension Drawdown (illustrative).
  - *Employment & NHS (5):* Annual Leave (5.6 weeks / 28-day cap / 12.07%), Statutory Sick Pay (April 2026 day-1 rules), Maternity Pay (SMP), Redundancy Pay (£751/wk cap), NHS Salary (verified England AfC 2026/27 points & NHSBSA tiers).
- **Guides & Legal/Trust Pages:** `/blog/` hub, 5 topic archive pages, 6 reviewed 2026/27 UK guides, `/about/`, `/contact/`, `/privacy-policy/`, `/terms-and-conditions/`, `/disclaimer/`.
- **Technical SEO:** `/sitemap.xml` (46 canonical URLs), `/robots.txt`, JSON-LD (`Organization`, `WebSite`, `BreadcrumbList`, `WebApplication`, `FAQPage`, `Article`), and env-gated consent-aware GA4/AdSense/GSC wiring.

---

## 2. Project Architecture

- `data/routes.ts` & `data/seo/keywords.ts` — Canonical URL registry, category cross-listings, and keyword/SEO specs.
- `lib/tax/registry.ts` & `lib/tax/2026-27/` — Multi-year tax configuration registry (`incomeTax.ts`, `nationalInsurance.ts`, `studentLoans.ts`, `pensions.ts`, `statutory.ts`, `vat.ts`).
- `lib/calculations/` — Pure, decimal-safe integer-pence engines (`payrollEngine.ts`, `selfEmployedEngine.ts`, `incomeTax.ts`, `nationalInsurance.ts`, `studentLoan.ts`, `hourly.ts`, `vat.ts`, `annualLeave.ts`, `statutoryPay.ts`, `pensionDrawdown.ts`, `taxCode.ts`).
- `lib/validation/` & `lib/formatting/` — Zod input schemas and `en-GB` GBP formatting helpers.
- `components/` — Accessible form controls (`min-h-[44px]`), multi-period breakdown tables, live header search, JSON-LD emitters, and consent-gated analytics.

---

## 3. Deliverable Reports

- `OFFICIAL-TAX-SOURCES.md` — Verified 2026/27 GOV.UK, HMRC, TPS, NHSBSA, and NHS Employers sources (`2026-12-02`) plus explicit exclusions.
- `CALCULATION-TEST-REPORT.md` — Executed unit & engine verification summary across all calculation modules.
- `SEO-AUDIT-REPORT.md` — Executed HTTP 200/404, canonical, `noindex`, sitemap, internal-link, and schema audit.
- `RESPONSIVE-TEST-REPORT.md` — CSS/DOM responsiveness, touch-target, ARIA, and measured WCAG 2.1 AA contrast audit.

---

## 4. Owner-Supplied Inputs Required Before Production Launch

1. **Contact & Data Controller Details:** Set `NEXT_PUBLIC_CONTACT_EMAIL` in production environment variables and insert the operator's legal business/publisher name on `/about/` and `/privacy-policy/`.
2. **Optional Production Integrations (`.env.example`):**
   - `NEXT_PUBLIC_GA4_MEASUREMENT_ID` (Google Analytics 4 — consent-gated)
   - `NEXT_PUBLIC_ADSENSE_CLIENT_ID` (Google AdSense — consent-gated)
   - `NEXT_PUBLIC_GSC_VERIFICATION` (Google Search Console verification meta tag)
3. **Manual Pre-Launch Visual Spot-Check:** Because headless Chromium/Playwright is not installed in the build container, perform a final visual walkthrough in Chrome DevTools across `320px`, `375px`, `768px`, and `1440px` viewports before DNS cutover.
4. **NHS Scope Notice:** Verified England Agenda for Change points and NHSBSA tiers are enabled; mid-step points for Bands 8c–9, London HCAS caps, and Scotland/Wales/NI AfC scales remain excluded until verified from primary circulars (custom gross salary input is supported).

---

## 5. Verification Commands

```bash
npm test          # Vitest suite across Phases 1–7
npm run typecheck # TypeScript strict check (tsc --noEmit)
npm run lint      # ESLint across app/components/lib/data/tests
npm run build     # Next.js production build
```
