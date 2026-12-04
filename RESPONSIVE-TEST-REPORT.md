# Responsive & Accessibility Audit Report — My Work Calculators

**Audit Date:** 2026-12-02  
**Scope:** Homepage, Directory (`/calculators/`), 5 Category Hubs, 22 Calculator Pages, Blog Hub & Guides (`/blog/`), Legal/Trust Pages, Custom 404  
**Target Viewports Audited (Code & CSS Grid Audit):** `320px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1440px`

---

## 1. Execution Method & Scope Boundary

- **Automated Verification Executed:** Static DOM/CSS assertions (`tests/phase6-responsive-a11y.test.ts`), mathematical WCAG 2.1 AA contrast-ratio calculations across every foreground/background pair, TypeScript strict checking (`tsc --noEmit`), Next.js production build (`compile_applet`), and ESLint (`eslint .`).
- **Environment Limitation Flagged:** Headless browser binaries (`playwright`, `chromium`, `google-chrome`) are not installed in this container runtime. Live rendered pixel screenshots and browser-computed `scrollWidth` measurements across physical breakpoints were therefore **not** executed in-container and should be spot-checked manually in Chrome DevTools Device Mode prior to public DNS launch.

---

## 2. Issues Found & Fixed During Phase 6

1. **Segmented Toggle Mobile Overflow at `320px` (`components/calculators/FormFields.tsx`):**
   - *Cause:* `SegmentedToggle` previously used `grid-cols-2` with `whitespace-nowrap` and `min-h-[40px]`. Longer UK option labels (such as `Qualifying (£6,240–£50,270)` and `Class 4 & 2 (Self-Employed)`) exceeded narrow `320px` card column widths and fell below `44px` touch targets.
   - *Fix:* Switched to `grid-cols-1 min-[380px]:grid-cols-2` (or `sm:grid-cols-3` for 3-option toggles), removed `whitespace-nowrap`, applied `leading-snug text-center`, and increased all toggle buttons, checkboxes, tax-year selects, and reset buttons to `min-h-[44px]`.
2. **Multi-Period Result Tables & Large KPI Numbers on Mobile (`components/calculators/ResultBreakdown.tsx`):**
   - *Fix:* Added `-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0`, `min-w-[140px]` item columns with `whitespace-nowrap` numeric cells (`Annual`, `Monthly`, `Weekly`), and responsive `text-xl sm:text-2xl break-words` KPI sizing so `£` figures never split mid-number or push past viewport edges.
3. **Header Spacing & Search Overlay Containment (`SiteHeader.tsx`, `HeaderSearch.tsx`):**
   - *Fix:* Refined header gap to `gap-4 sm:gap-8` (`72px` height = `11.25%` of a `640px` mobile viewport, below the `15%` ceiling), constrained desktop autocomplete dropdown width with `max-w-[calc(100vw-2rem)]`, and added `max-h-[calc(100vh-73px)] overflow-y-auto` to the mobile drawer.
4. **WCAG 2.1 AA Colour Contrast Remediation (`text-[#0F9D8A]` -> `text-[#0B7A6B]`):**
   - *Finding:* Exact relative-luminance math showed `#0F9D8A` on `#FFFFFF` yielded `3.38:1`, below the `4.5:1` WCAG AA normal-text requirement.
   - *Fix:* Replaced all small/normal-text teal classes across `app/` and `components/` with `#0B7A6B` (`5.24:1` on `#FFFFFF`, `5.00:1` on `#F8FAFC`), while keeping `#0F9D8A` strictly for graphical icons (`>= 3:1` non-text contrast) and subtle borders.
5. **Global Overflow & Reduced Motion (`app/globals.css`):**
   - *Fix:* Added `overflow-x: clip` on `html`/`body` (preserving `position: sticky` on the header) and `@media (prefers-reduced-motion: reduce)` handling.

---

## 3. Verified WCAG 2.1 AA Contrast Ratios (Measured via Node Script)

| Foreground | Background | Ratio | WCAG AA (`>= 4.5:1`) |
|---|---|---:|---|
| `#17324D` (Navy headings) | `#FFFFFF` | 13.13:1 | Pass |
| `#17324D` (Navy headings) | `#F8FAFC` | 12.55:1 | Pass |
| `#172033` (Primary ink) | `#FFFFFF` | 16.27:1 | Pass |
| `#172033` (Primary ink) | `#F8FAFC` | 15.55:1 | Pass |
| `#64748B` (Secondary ink) | `#FFFFFF` | 4.76:1 | Pass |
| `#64748B` (Secondary ink) | `#F8FAFC` | 4.55:1 | Pass |
| `#2563EB` (Brand blue links) | `#FFFFFF` | 5.17:1 | Pass |
| `#2563EB` (Brand blue links) | `#F8FAFC` | 4.94:1 | Pass |
| `#FFFFFF` on `#2563EB` (Primary CTA) | `#2563EB` | 5.17:1 | Pass |
| `#0B7A6B` (Teal eyebrow text) | `#FFFFFF` | 5.24:1 | Pass |
| `#0B7A6B` (Teal eyebrow text) | `#F8FAFC` | 5.00:1 | Pass |
| `#5EEAD4` on `#17324D` (Dark card accent) | `#17324D` | 8.87:1 | Pass |
| `#92400E` on `#FFFBEB` (Warning banner) | `#FFFBEB` | 6.84:1 | Pass |
| `#DC2626` on `#FFFFFF` (Field errors) | `#FFFFFF` | 4.83:1 | Pass |

---

## 4. Accessibility Checklist Status

- **Keyboard Navigation & Skip Link:** Skip-to-content link (`#main-content`) present in `app/layout.tsx`; visible `focus-visible:outline-2` focus rings on links, buttons, selects, and inputs.
- **Form Labels & Error Announcements:** Every input has an explicit `<label htmlFor>`, `aria-invalid`, `aria-describedby`, and `role="alert"` inline error message; live calculator results sit inside `aria-live="polite"`.
- **Touch Targets:** Primary buttons, header menu trigger, filter tabs, segmented toggles, checkboxes, and related links enforce `min-h-[44px]` / `h-11`.
- **Browser Safety:** Zero `window.alert()` or `window.open()` calls anywhere in the application.
