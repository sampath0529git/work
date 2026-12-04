# Calculation Engine Verification Report — My Work Calculators (2026/27)

**Tax Year Covered:** 2026/27 (6 April 2026 – 5 April 2027)  
**Currency & Precision:** GBP (£), pure integer-pence arithmetic via `decimal.js` (`ROUND_HALF_UP`)  
**Source Ledger:** See `OFFICIAL-TAX-SOURCES.md` for verified GOV.UK / HMRC / TPS / NHSBSA URLs and check dates (`2026-12-02`).

---

## 1. Engine Architecture & Separation Rules

- **Framework-Free Pure Engines (`lib/calculations/`):** All calculations run independently of React/Next.js UI components, importing 2026/27 constants exclusively from `lib/tax/registry.ts` (`lib/tax/2026-27/`).
- **Shared Payroll Engine (`payrollEngine.ts`):** Reused across Take-Home Pay, Part-Time Salary, Overtime Pay, Employer Cost, Salary Sacrifice, Workplace Pension, Pension Tax Relief, and NHS Salary.
- **Shared Self-Employed Engine (`selfEmployedEngine.ts`):** Reused across Self-Employed Tax, Sole Trader Tax, and Self Assessment Tax—never applies Class 1 Employee NI to self-employed profits.
- **Regional Separation:** England/Wales/Northern Ireland (`rUK`) and Scottish (`scotland` / `S` tax codes) Income Tax bands remain strictly separate, while NI, dividends, and student loans apply according to official UK/Scotland jurisdiction rules.

---

## 2. Executed Calculation Test Cases (`vitest run`)

All tests below executed cleanly in `tests/phase3-payroll-tax.test.ts` and `tests/phase3-statutory-vat-pensions.test.ts`:

| Engine / Rule Tested | Sample Input | Expected / Verified Output |
|---|---|---|
| rUK Income Tax (`1257L`) | £0 / £12,570 / £50,270 / £50,271 | £0.00 / £0.00 / £7,540.00 / £7,540.40 |
| PA Taper (>£100,000) | £100,000 / £110,000 / £125,140 / £135,140 | PA £12,570→£7,570→£0; Tax £27,432 / £33,432 / £42,516 / £47,016 |
| Scottish Income Tax (`2026/27`) | £16,537 / £29,526 / £43,662 / £60,000 / £125,140 | £753.73 / £3,351.53 / £6,320.09 / £13,182.05 / £47,701.55 |
| Special PAYE Codes | `BR` / `NT` / `K500` on £20,000 | £4,000.00 / £0.00 / £5,000.00 |
| Class 1 Employee NI (Cat A) | £50,270 / £60,270 annual; £3,000/mo; £500/wk | £3,016.00 / £3,216.00 / £156.16 / £20.64 |
| Class 1 Employer NI (15% > £5,000) | £35k Cat A / £35k Cat M (<21) / £60,270 Cat H (<25) / £100k w/ £10,500 EA | £4,500.00 / £0.00 / £1,500.00 / £3,750.00 |
| Self-Employed Class 4 & Class 2 | £6,000 (voluntary) / £7,105 (SPT) / £60,270 | £189.80 Class 2 / £0 (auto credit) / £2,462.00 Class 4 |
| Student Loans (2026/27) | £30k Plan 1 / £30k Plan 5 / £40k Plan 2 + PG | £279.00 / £450.00 / £955.00 + £1,140.00 = £2,095.00 |
| Pension Payroll Parity & Sacrifice | £60,000 @ 5% Net Pay vs Relief at Source vs Salary Sacrifice | Net Pay £43,557.40 == RAS £43,557.40; Sacrifice £43,617.40 (+£60 NI saved) |
| EV Salary Sacrifice (4% BIK) | £50k gross, £5k lease sacrifice, £40k P11D EV | £1,600 BIK taxable benefit; £6,806.00 Income Tax |
| Self-Employed / Sole Trader | £65,000 turnover, £15,000 expenses (£50k profit) | Tax £7,486.00 + Class 4 £2,245.80 = £9,731.80 (POA £4,865.90) |
| UK VAT (20%) | Add 20% to £100 / Remove 20% from £120 | £120.00 gross (£20 VAT) / £100.00 net (£20 VAT) |
| Hourly / Salary-to-Hourly / Part-Time / Overtime | £15/hr×40h×52w; £39k÷1,950h; 60% of £50k; 10h@£20×1.5 on £30k | £31,200/yr; £20.00/hr; £30,000/yr; £300 gross (£216 net) |
| Statutory Annual Leave | 5d / 6d (cap) / 3d / 100 irregular hrs (12.07%) / 0.5yr leaver | 28d / 28d (capped) / 16.8d / 12.07h / 14d |
| Statutory Sick Pay (April 2026+) | 5 sick days on £400/wk vs £100/wk AWE | 0 waiting days; £123.25/wk (capped) vs £80.00/wk (80% rule) |
| Statutory Maternity Pay (SMP) | 39 wks on £500/wk vs £120/wk (<£129 LEL) | £9,112.56 (6×£450 + 33×£194.32) vs £0 (ineligible) |
| Statutory Redundancy Pay | <2 yrs; age 44 (6 yrs @ £900/wk); max (65, 25 yrs, £1k/wk) | £0; 7.5×£751 = £5,632.50; 20 yrs×1.5×£751 = £22,530.00 |
| Pension Drawdown (Illustrative) | £200k pot, 25% PCLS, £12,570/yr drawdown, 4% growth, 0.5% fee | £50k lump sum, £150k drawdown pot, £0 tax, positive Yr 10 balance |

---

## 3. Explicit Scope Limitations & Disclaimers

- **Estimates Only:** Payroll timing (cumulative vs Week 1/Month 1 PAYE periods), company-specific benefits in kind, director annualised NI methods, and HMRC in-year coding adjustments can differ from standard annualised estimates.
- **NHS Exclusions Flagged:** Unverified mid-step pay points for NHS England Bands 8c, 8d, and 9, London High-Cost Area Supplement (HCAS) exact caps, and devolved Scotland/Wales/NI NHS scales are excluded with explicit warnings and a custom gross salary input option.
- **No Guaranteed Investment Returns:** Pension drawdown projections strictly illustrate user-chosen growth, fee, and inflation rates.
