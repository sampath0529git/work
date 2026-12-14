'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { calculateLtdComparison } from '@/lib/calculations/ltdComparison';
import {
  calculateSelfEmployedTax,
  type SelfEmployedExpenseMode,
  type SelfEmployedInputMode,
} from '@/lib/calculations/selfEmployedEngine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
import type { UndergraduatePlan } from '@/lib/calculations/studentLoan';
import { formatPenceAsGbp, poundsToPence } from '@/lib/formatting/money';
import type { UkTaxRegion } from '@/lib/tax/types';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';
import { SoleTraderResults } from './SoleTraderResults';

const soleTraderPageSchema = z.object({
  inputMode: z.enum(['turnover', 'profit']),
  turnover: z.coerce
    .number({ message: 'Enter a valid turnover amount' })
    .min(0, 'Turnover cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  expenses: z.coerce
    .number({ message: 'Enter a valid expense amount' })
    .min(0, 'Expenses cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  directProfit: z.coerce
    .number({ message: 'Enter a valid profit amount' })
    .min(0, 'Profit cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  payeSalary: z.coerce
    .number({ message: 'Enter a valid PAYE salary' })
    .min(0, 'Salary cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  pensionNet: z.coerce
    .number({ message: 'Enter a valid pension amount' })
    .min(0, 'Pension contribution cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  directorSalary: z.coerce
    .number({ message: 'Enter a valid director salary' })
    .min(0, 'Director salary cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
});

interface SoleTraderPreset {
  label: string;
  inputMode: SelfEmployedInputMode;
  turnover: string;
  expenses: string;
  expenseMode: SelfEmployedExpenseMode;
  directProfit: string;
  payeSalary: string;
  region: UkTaxRegion;
  undergradPlan: UndergraduatePlan;
  hasPostgradLoan: boolean;
  includeVoluntaryClass2: boolean;
  isVatRegistered: boolean;
  pensionNet: string;
  compareLtd: boolean;
  directorSalary: string;
  applyEmploymentAllowance: boolean;
}

const PRESETS: SoleTraderPreset[] = [
  {
    label: '£50k profit',
    inputMode: 'turnover',
    turnover: '65000',
    expenses: '15000',
    expenseMode: 'auto',
    directProfit: '50000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: true,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: '£30k profit',
    inputMode: 'profit',
    turnover: '38000',
    expenses: '8000',
    expenseMode: 'auto',
    directProfit: '30000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: true,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: '£80k + Ltd compare',
    inputMode: 'turnover',
    turnover: '95000',
    expenses: '15000',
    expenseMode: 'auto',
    directProfit: '80000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: true,
    pensionNet: '0',
    compareLtd: true,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: 'Scotland £50k',
    inputMode: 'profit',
    turnover: '50000',
    expenses: '0',
    expenseMode: 'actual',
    directProfit: '50000',
    payeSalary: '0',
    region: 'scotland',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: true,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: '£6.5k (Class 2)',
    inputMode: 'profit',
    turnover: '6500',
    expenses: '0',
    expenseMode: 'actual',
    directProfit: '6500',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: true,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: false,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
];

const EXPENSE_CATEGORIES = [
  'Office supplies, postage, and accounting/business software',
  'Business travel, fuel, mileage, and public transport',
  'Tools, laptops, machinery, and work equipment',
  'Home office costs (HMRC flat rate or business room proportion)',
  'Advertising, website hosting, and client marketing',
  'Public liability / professional indemnity insurance and legal fees',
  'Business telephone and internet proportion',
];

function sanitizeNonNegParam(val: string | null, fallback: string): string {
  if (!val) return fallback;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 10_000_000) return fallback;
  return String(num);
}

export function SoleTraderTaxCalculator() {
  const searchParams = useSearchParams();

  const initialMode = searchParams.get('mode');
  const initialBasis = searchParams.get('basis');
  const initialRegion = searchParams.get('region');
  const initialSl = searchParams.get('sl');
  const initialPg = searchParams.get('pg');
  const initialClass2 = searchParams.get('class2');
  const initialVat = searchParams.get('vat');
  const initialLtd = searchParams.get('ltd');
  const initialEa = searchParams.get('ea');

  const [inputMode, setInputMode] = useState<SelfEmployedInputMode>(
    initialMode === 'profit' || initialMode === 'turnover' ? initialMode : 'turnover',
  );
  const [turnover, setTurnover] = useState(() =>
    sanitizeNonNegParam(searchParams.get('turnover'), '65000'),
  );
  const [expenses, setExpenses] = useState(() =>
    sanitizeNonNegParam(searchParams.get('expenses'), '15000'),
  );
  const [expenseMode, setExpenseMode] = useState<SelfEmployedExpenseMode>(
    initialBasis === 'auto' || initialBasis === 'actual' || initialBasis === 'trading-allowance'
      ? initialBasis
      : 'auto',
  );
  const [directProfit, setDirectProfit] = useState(() =>
    sanitizeNonNegParam(searchParams.get('profit'), '50000'),
  );
  const [payeSalary, setPayeSalary] = useState(() =>
    sanitizeNonNegParam(searchParams.get('salary'), '0'),
  );
  const [region, setRegion] = useState<UkTaxRegion>(
    initialRegion === 'rUK' || initialRegion === 'scotland' ? initialRegion : 'rUK',
  );
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>(
    initialSl === 'none' ||
      initialSl === 'plan1' ||
      initialSl === 'plan2' ||
      initialSl === 'plan4' ||
      initialSl === 'plan5'
      ? initialSl
      : 'none',
  );
  const [hasPostgradLoan, setHasPostgradLoan] = useState(
    initialPg === '1' || initialPg === 'true',
  );
  const [includeVoluntaryClass2, setIncludeVoluntaryClass2] = useState(
    initialClass2 === '1' || initialClass2 === 'true',
  );
  const [isVatRegistered, setIsVatRegistered] = useState(
    initialVat === '1' || initialVat === 'true',
  );
  const [pensionNet, setPensionNet] = useState(() =>
    sanitizeNonNegParam(searchParams.get('pension'), '0'),
  );
  const [compareLtd, setCompareLtd] = useState(
    initialLtd === null ? true : initialLtd === '1' || initialLtd === 'true',
  );
  const [directorSalary, setDirectorSalary] = useState(() =>
    sanitizeNonNegParam(searchParams.get('dsalary'), '12570'),
  );
  const [applyEmploymentAllowance, setApplyEmploymentAllowance] = useState(
    initialEa === '1' || initialEa === 'true',
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      soleTraderPageSchema.safeParse({
        inputMode,
        turnover: turnover.trim() === '' ? '0' : turnover,
        expenses: expenses.trim() === '' ? '0' : expenses,
        directProfit: directProfit.trim() === '' ? '0' : directProfit,
        payeSalary: payeSalary.trim() === '' ? '0' : payeSalary,
        pensionNet: pensionNet.trim() === '' ? '0' : pensionNet,
        directorSalary: directorSalary.trim() === '' ? '12570' : directorSalary,
      }),
    [inputMode, turnover, expenses, directProfit, payeSalary, pensionNet, directorSalary],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateSelfEmployedTax({
      taxYearId: '2026-27',
      inputMode: d.inputMode,
      annualTurnoverPence: poundsToPence(d.turnover),
      allowableExpensesPence: poundsToPence(d.expenses),
      expenseMode,
      directProfitPence: poundsToPence(d.directProfit),
      payeSalaryPence: poundsToPence(d.payeSalary),
      pensionReliefAtSourceNetPence: poundsToPence(d.pensionNet),
      region,
      includeVoluntaryClass2,
      undergradPlan,
      hasPostgradLoan,
      studentLoanRoundToWholePounds: false,
    });
  }, [parsed, expenseMode, region, includeVoluntaryClass2, undergradPlan, hasPostgradLoan]);

  const ltdResult = useMemo(() => {
    if (!parsed.success || !result || !compareLtd) return null;
    const d = parsed.data;
    return calculateLtdComparison({
      taxYearId: '2026-27',
      tradingProfitPence: result.taxableSelfEmployedProfitPence,
      desiredDirectorSalaryPence: poundsToPence(d.directorSalary),
      applyEmploymentAllowance,
      externalPayeSalaryPence: poundsToPence(d.payeSalary),
      region,
      undergradPlan,
      hasPostgradLoan,
    });
  }, [parsed, result, compareLtd, applyEmploymentAllowance, region, undergradPlan, hasPostgradLoan]);

  function applyPreset(p: SoleTraderPreset) {
    setInputMode(p.inputMode);
    setTurnover(p.turnover);
    setExpenses(p.expenses);
    setExpenseMode(p.expenseMode);
    setDirectProfit(p.directProfit);
    setPayeSalary(p.payeSalary);
    setRegion(p.region);
    setUndergradPlan(p.undergradPlan);
    setHasPostgradLoan(p.hasPostgradLoan);
    setIncludeVoluntaryClass2(p.includeVoluntaryClass2);
    setIsVatRegistered(p.isVatRegistered);
    setPensionNet(p.pensionNet);
    setCompareLtd(p.compareLtd);
    setDirectorSalary(p.directorSalary);
    setApplyEmploymentAllowance(p.applyEmploymentAllowance);
  }

  function handleReset() {
    applyPreset(PRESETS[0]);
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('mode', inputMode);
    if (inputMode === 'turnover') {
      params.set('turnover', turnover || '0');
      params.set('expenses', expenses || '0');
      params.set('basis', expenseMode);
    } else {
      params.set('profit', directProfit || '0');
    }
    if (Number(payeSalary) > 0) params.set('salary', payeSalary);
    if (region !== 'rUK') params.set('region', region);
    if (undergradPlan !== 'none') params.set('sl', undergradPlan);
    if (hasPostgradLoan) params.set('pg', '1');
    if (includeVoluntaryClass2) params.set('class2', '1');
    if (isVatRegistered) params.set('vat', '1');
    if (Number(pensionNet) > 0) params.set('pension', pensionNet);
    if (!compareLtd) params.set('ltd', '0');
    if (directorSalary !== '12570') params.set('dsalary', directorSalary);
    if (applyEmploymentAllowance) params.set('ea', '1');

    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.history.replaceState(null, '', `?${params.toString()}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;
  const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
  const numericTurnover = Number(turnover || 0);
  const numericExpenses = Number(expenses || 0);
  const showTradingAllowanceHint =
    inputMode === 'turnover' &&
    expenseMode === 'auto' &&
    Number.isFinite(numericExpenses) &&
    numericExpenses < rules.tradingAllowance.amountPounds;
  const expensesExceedTurnover =
    inputMode === 'turnover' &&
    expenseMode !== 'trading-allowance' &&
    Number.isFinite(numericTurnover) &&
    Number.isFinite(numericExpenses) &&
    numericExpenses > numericTurnover;

  return (
    <div className="space-y-4">
      {/* Quick Presets & Browser Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick examples:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-medium text-[#172033] transition-colors hover:border-[#007958] hover:bg-[#ECFDF5] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#007958]" />
            <span>Calculations run locally in your browser</span>
          </span>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#005EB8] backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-[#005EB8]"
          >
            {copiedLink ? (
              <>
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Copy shareable link</span>
              </>
            )}
          </button>
        </div>
      </div>

      <TwoColumnCalculatorGrid
        form={
          <form
            onSubmit={(e) => e.preventDefault()}
            className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
          >
            <FormHeaderBar onReset={handleReset} />

            <SegmentedToggle
              label="Income entry method"
              value={inputMode}
              onChange={setInputMode}
              options={[
                { value: 'turnover', label: 'Turnover & expenses' },
                { value: 'profit', label: 'I know my profit' },
              ]}
            />

            {inputMode === 'turnover' ? (
              <>
                <NumberInputField
                  id="st-turnover"
                  label="Annual sole trader turnover"
                  prefix="£"
                  value={turnover}
                  onChange={setTurnover}
                  hint={
                    isVatRegistered
                      ? 'Enter gross receipts excluding VAT (VAT-registered business).'
                      : 'Total annual trading sales before deducting allowable expenses.'
                  }
                  error={fieldErrors.turnover?.[0]}
                />

                <NumberInputField
                  id="st-expenses"
                  label="Allowable business expenses"
                  prefix="£"
                  value={expenses}
                  onChange={setExpenses}
                  hint={
                    expenseMode === 'trading-allowance'
                      ? 'Ignored while £1,000 Trading Allowance is selected.'
                      : expensesExceedTurnover
                        ? 'Expenses exceed turnover: taxable profit is floored at £0.00 (loss relief is separate).'
                        : 'Wholly and exclusively business costs (equipment, software, travel, insurance).'
                  }
                  error={fieldErrors.expenses?.[0]}
                />

                <details className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-2 text-xs text-[#475569]">
                  <summary className="cursor-pointer font-semibold text-[#172033] focus-visible:outline-2 focus-visible:outline-[#005EB8]">
                    Allowable sole trader expense categories
                  </summary>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    {EXPENSE_CATEGORIES.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>

                <SelectField
                  id="st-expense-mode"
                  label="Expenses vs £1,000 Trading Allowance"
                  value={expenseMode}
                  onChange={(val) => setExpenseMode(val as SelfEmployedExpenseMode)}
                  options={[
                    { value: 'auto', label: 'Automatic (pick whichever saves more tax)' },
                    { value: 'actual', label: 'Use actual allowable expenses' },
                    { value: 'trading-allowance', label: 'Claim £1,000 Trading Allowance instead' },
                  ]}
                  hint={
                    showTradingAllowanceHint
                      ? 'Expenses are below £1,000, so Auto applies the £1,000 Trading Allowance.'
                      : 'You cannot deduct both actual expenses and the £1,000 Trading Allowance.'
                  }
                />
              </>
            ) : (
              <NumberInputField
                id="st-direct-profit"
                label="Annual sole trader taxable profit"
                prefix="£"
                value={directProfit}
                onChange={setDirectProfit}
                hint="Net business profit after allowable expenses or the £1,000 Trading Allowance."
                error={fieldErrors.directProfit?.[0]}
              />
            )}

            <NumberInputField
              id="st-paye-salary"
              label="Optional PAYE employed salary"
              prefix="£"
              value={payeSalary}
              onChange={setPayeSalary}
              hint="Taxed first under standard 1257L / S1257L; sole trader profits stack on top."
              error={fieldErrors.payeSalary?.[0]}
            />

            <SegmentedToggle
              label="UK tax region"
              value={region}
              onChange={setRegion}
              options={[
                { value: 'rUK', label: 'England, Wales & NI' },
                { value: 'scotland', label: 'Scotland' },
              ]}
            />

            <SelectField
              id="st-student-loan"
              label="Student loan plan"
              value={undergradPlan}
              onChange={(val) => setUndergradPlan(val as UndergraduatePlan)}
              options={[
                { value: 'none', label: 'None' },
                { value: 'plan1', label: 'Plan 1 (£26,900 threshold, 9%)' },
                { value: 'plan2', label: 'Plan 2 (£29,385 threshold, 9%)' },
                { value: 'plan4', label: 'Plan 4 Scotland (£33,795 threshold, 9%)' },
                { value: 'plan5', label: 'Plan 5 (£25,000 threshold, 9%)' },
              ]}
            />

            <CheckboxField
              id="st-postgrad-loan"
              label="Include Postgraduate Loan (£21,000 threshold, 6%)"
              checked={hasPostgradLoan}
              onChange={setHasPostgradLoan}
            />

            <CheckboxField
              id="st-voluntary-class2"
              label="Include voluntary Class 2 NI if profit < £7,105 (£3.65/week)"
              checked={includeVoluntaryClass2}
              onChange={setIncludeVoluntaryClass2}
              hint={
                result?.class2CreditProtected
                  ? 'Profit is £7,105 or above: NI credit is automatic at £0.'
                  : 'Adds £189.80/year (52 × £3.65) below £7,105 to protect your State Pension record.'
              }
            />

            <CheckboxField
              id="st-vat-registered"
              label="VAT registered business (£90,000 threshold)"
              checked={isVatRegistered}
              onChange={setIsVatRegistered}
              hint="UK sole traders must register for VAT once rolling 12-month taxable turnover exceeds £90,000."
            />

            <NumberInputField
              id="st-pension-net"
              label="Optional personal pension paid (net Relief at Source)"
              prefix="£"
              value={pensionNet}
              onChange={setPensionNet}
              hint={
                result && result.pensionGrossPence > 0
                  ? `Grossed up ÷ 0.8 to ${formatPenceAsGbp(result.pensionGrossPence)} (extends basic-rate band; does not cut Class 4 NI).`
                  : 'Provider adds 20% basic-rate relief (gross = net ÷ 0.8). Annual allowance £60,000.'
              }
              error={fieldErrors.pensionNet?.[0]}
            />

            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
              <CheckboxField
                id="st-compare-ltd"
                label="Compare against Limited Company (Corp Tax + Dividends)"
                checked={compareLtd}
                onChange={setCompareLtd}
                hint="Compares 2026/27 sole trader take-home against extracting all profit via director salary + dividends (19%/25% Corp Tax, 10.75%/35.75%/39.35% dividends)."
              />
              {compareLtd && (
                <>
                  <NumberInputField
                    id="st-director-salary"
                    label="Assumed Ltd director salary"
                    prefix="£"
                    value={directorSalary}
                    onChange={setDirectorSalary}
                    hint="£12,570 uses full Personal Allowance with £0 Employee Class 1 NI (Employer NI 15% applies above £5,000)."
                    error={fieldErrors.directorSalary?.[0]}
                  />
                  <CheckboxField
                    id="st-employment-allowance"
                    label="Company qualifies for Employment Allowance (£0 Employer NI)"
                    checked={applyEmploymentAllowance}
                    onChange={setApplyEmploymentAllowance}
                    hint="Usually requires 2+ directors/employees earning above £5,000; single-director companies are normally ineligible."
                  />
                </>
              )}
            </div>
          </form>
        }
        results={
          <SoleTraderResults
            result={result}
            ltdResult={ltdResult}
            isVatRegistered={isVatRegistered}
          />
        }
      />
    </div>
  );
}
