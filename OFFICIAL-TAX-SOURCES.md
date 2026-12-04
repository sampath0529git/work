# Official UK Tax Sources & Verification Ledger (2026/27)

Every rate, threshold, cap, and effective date used by **My Work Calculators** for the **2026/27 tax year (6 April 2026 – 5 April 2027)** has been checked against official GOV.UK, HMRC, Teachers' Pensions, NHSBSA, and NHS Employers publications on **2 December 2026**.

**Verification Policy:** No unverified tax values are silently used in calculations. Any item not fully verifiable from official tables is explicitly marked `unverified` or excluded.

---

## 1. Income Tax (England, Wales & Northern Ireland)
- **Source URL:** https://www.gov.uk/income-tax-rates
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27):**
  - Personal Allowance: **£12,570** (standard tax code `1257L`)
  - Personal Allowance Taper: Reduced by **£1 for every £2** of adjusted net income over **£100,000** (reaches £0 at **£125,140**)
  - Basic rate (**20%**): £12,571 to £50,270 (£37,700 band width)
  - Higher rate (**40%**): £50,271 to £125,140 (£74,870 taxable width at zero Personal Allowance; £37,701–£125,140 total income)
  - Additional rate (**45%**): Over £125,140

## 2. Scottish Income Tax
- **Source URL:** https://www.gov.uk/scottish-income-tax
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27):**
  - Personal Allowance: **£12,570** (same UK-wide taper above £100,000)
  - Starter rate (**19%**): £12,571 to £16,537 (band width £3,967)
  - Basic rate (**20%**): £16,538 to £29,526 (band width £12,989)
  - Intermediate rate (**21%**): £29,527 to £43,662 (band width £14,136)
  - Higher rate (**42%**): £43,663 to £75,000 (band width £31,338)
  - Advanced rate (**45%**): £75,001 to £125,140
  - Top rate (**48%**): Over £125,140

## 3. Dividend & Savings Tax (Self Assessment)
- **Source URL:** https://www.gov.uk/tax-on-dividends and https://www.gov.uk/apply-tax-free-interest-on-savings
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27):**
  - Dividend Allowance: **£500**
  - Dividend Basic rate: **10.75%** | Higher rate: **35.75%** | Additional rate: **39.35%**
  - Personal Savings Allowance: **£1,000** (basic rate), **£500** (higher rate), **£0** (additional rate)
  - Starting Rate for Savings: Up to **£5,000** where non-savings taxable income is below **£17,570**

## 4. National Insurance (Class 1 Employee, Class 1 Employer, Class 2 & 4 Self-Employed)
- **Source URLs:**
  - https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027
  - https://www.gov.uk/national-insurance-rates-letters
  - https://www.gov.uk/self-employed-national-insurance-rates
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27):**
  - **Employee Class 1 (Category A):**
    - Primary Threshold (PT): **£12,570/year** (£1,048/month, £242/week)
    - Upper Earnings Limit (UEL): **£50,270/year** (£4,189/month, £967/week)
    - Main rate (PT to UEL): **8%** | Upper rate (above UEL): **2%**
  - **Employer Class 1 Secondary:**
    - Secondary Threshold (ST): **£5,000/year** (£417/month, £96/week)
    - Employer rate: **15%**
    - Upper Secondary Threshold (Under 21 Category M / Apprentice under 25 Category H / Veteran Year 1 Category V): **£50,270/year** (£4,189/month, £967/week) — 0% up to UST, 15% above
    - Employment Allowance: **£10,500/year** (eligible employers)
    - Class 1A / 1B rate: **15%**
  - **Self-Employed Class 4 & Class 2:**
    - Class 4 Lower Profits Limit (LPL): **£12,570** | Upper Profits Limit (UPL): **£50,270**
    - Class 4 Main rate (LPL to UPL): **6%** | Upper rate (above UPL): **2%**
    - Class 2 mandatory charge: Abolished (non-mandatory)
    - Class 2 Small Profits Threshold (SPT): **£7,105/year** (automatic NI credit at/above £7,105)
    - Class 2 Voluntary weekly rate (below £7,105): **£3.65/week**

## 5. Student Loan Repayments
- **Source URL:** https://www.gov.uk/repaying-your-student-loan/what-you-pay
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27):**
  - **Plan 1:** £26,900/year (£2,241.66/month, £517.30/week) at **9%**
  - **Plan 2:** £29,385/year (£2,448.75/month, £565.09/week) at **9%**
  - **Plan 4 (Scotland):** £33,795/year (£2,816.25/month, £649.90/week) at **9%**
  - **Plan 5:** £25,000/year (£2,083.33/month, £480.76/week) at **9%**
  - **Postgraduate Loan:** £21,000/year (£1,750.00/month, £403.84/week) at **6%**

## 6. Workplace Pensions, EV BIK & Teachers' Pension Scheme
- **Source URLs:**
  - https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay
  - https://www.gov.uk/expenses-and-benefits-company-cars
  - https://www.teacherspensions.co.uk/members/calculators/calculating-contributions.aspx
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27):**
  - Auto-enrolment Earnings Trigger: **£10,000/year** (£833/month, £192/week)
  - Qualifying Earnings Band: **£6,240** to **£50,270/year** (£520 to £4,189/month; £120 to £967/week)
  - Statutory Minimums: **8%** total (minimum **3%** employer; typically 5% employee including relief)
  - Pension Annual Allowance: **£60,000/year** (tapered above £260k adjusted / £200k threshold income down to £10,000; MPAA £10,000)
  - Electric Vehicle (0g/km CO₂) Company Car Benefit-in-Kind (BIK): **4%** for 2026/27
  - Teachers' Pension Scheme (England & Wales, from 1 April 2026):
    - Up to £36,198.99: **7.4%**
    - £36,199.00 – £48,727.99: **8.9%**
    - £48,728.00 – £57,776.99: **9.9%**
    - £57,777.00 – £76,572.99: **10.5%**
    - £76,573.00 – £104,413.99: **11.6%**
    - £104,414.00 and above: **12.0%**

## 7. VAT & National Living Wage
- **Source URLs:** https://www.gov.uk/vat-rates and https://www.gov.uk/national-minimum-wage-rates
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27):**
  - VAT Standard rate: **20%** | Reduced rate: **5%** | Zero rate: **0%**
  - VAT Registration threshold: **£90,000** | Deregistration threshold: **£88,000**
  - National Living Wage (age 21+ from April 2026): **£12.71/hour** (age 18–20: **£10.85/hour**)

## 8. Statutory Employment Entitlements & Pay
- **Source URLs:**
  - https://www.gov.uk/holiday-entitlement-rights
  - https://www.gov.uk/statutory-sick-pay
  - https://www.gov.uk/maternity-pay-leave/pay
  - https://www.gov.uk/redundancy-your-rights/redundancy-pay
- **Date Checked:** 2026-12-02
- **Status:** `verified`
- **Verified Values (2026/27, effective April 2026):**
  - **Annual Leave:** **5.6 weeks** statutory entitlement; capped at **28 days** for 5+ days/week; **12.07%** accrual rate for irregular-hours & part-year workers
  - **Statutory Sick Pay (SSP — effective 6 April 2026):** **£123.25/week** OR **80% of average weekly earnings**, whichever is lower; payable from **day 1** (0 waiting days; Lower Earnings Limit removed)
  - **Statutory Maternity Pay (SMP):**
    - First 6 weeks: **90%** of Average Weekly Earnings (AWE)
    - Remaining 33 weeks: **£194.32/week** or **90% of AWE**, whichever is lower
    - Qualifying Lower Earnings Limit: **£129/week**
  - **Statutory Redundancy Pay:**
    - Age multipliers: **0.5** week (under 22), **1.0** week (22–40), **1.5** weeks (41+)
    - Service cap: **20 complete years** | Weekly pay cap: **£751/week** | Max statutory payout: **£22,530**
    - Tax-free statutory/termination threshold: **£30,000**

## 9. NHS Agenda for Change & NHS Pension Scheme (England, 2026/27)
- **Source URLs:**
  - https://www.nhsemployers.org/articles/pay-and-conditions-circulars
  - https://www.nhsbsa.nhs.uk/member-hub/cost-being-scheme
- **Date Checked:** 2026-12-02
- **Status:** `partially-verified` (see details below)
- **Verified Values (England, effective 1 April 2026):**
  - Band 2: £25,272 | Band 3: £25,760 / £27,476 | Band 4: £28,392 / £31,157
  - Band 5: Entry £32,073 / Intermediate £34,592 / Top £39,043
  - Band 6: Entry £39,959 / Intermediate £42,170 / Top £48,117
  - Band 7: Entry £49,387 / Intermediate £51,932 / Top £56,515
  - Band 8a: £57,528 / £64,750 | Band 8b: £66,582 / £77,368
  - Band 8c: Entry £79,504 / Top £91,609 | Band 8d: Entry £94,356 / Top £108,814 | Band 9: Entry £112,782 / Top £129,783
  - NHS Pension Member Contribution Tiers (England, from 1 April 2026):
    - Up to £13,259: **5.2%** | £13,260–£28,854: **6.5%** | £28,855–£35,155: **8.3%**
    - £35,156–£52,778: **9.8%** | £52,779–£67,668: **10.7%** | £67,669+: **12.5%**
- **Unverified / Excluded Values (Flagged):**
  - Mid-step pay points for Bands 8c, 8d, and 9, plus regional NHS Scotland/Wales/NI AfC scales and High-Cost Area Supplement (HCAS) exact 2026/27 caps are **unverified** and therefore excluded from dropdown presets (NHS calculator supports only verified England AfC pay points plus custom gross salary entry, with explicit disclaimer).
