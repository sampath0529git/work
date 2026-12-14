'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { z } from 'zod';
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
import { SelfEmployedResults } from './SelfEmployedResults';

const selfEmployedPageSchema = z.object({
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
});

interface PresetScenario {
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
}

const PRESETS: PresetScenario[] = [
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
  },
  {
    label: '£60k profit',
    inputMode: 'profit',
    turnover: '70000',
    expenses: '10000',
    expenseMode: 'auto',
    directProfit: '60000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
  },
  {
    label: '£30k PAYE + £20k profit',
    inputMode: 'profit',
    turnover: '20000',
    expenses: '0',
    expenseMode: 'actual',
    directProfit: '20000',
    payeSalary: '30000',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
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
  },
];

const EXPENSE_CATEGORIES = [
  'Office supplies, postage, and business software subscriptions',
  'Business travel, fuel, train fares, and business mileage',
  'Tools, machinery, laptops, and work equipment',
  'Home office costs (simplified flat rate or business room proportion)',
  'Marketing, website hosting, and advertising',
  'Accountancy, legal fees, and business insurance',
  'Business phone and internet proportion',
];

function sanitizeNonNegParam(val: string | null, fallback: string): string {
  if (!val) return fallback;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 10_000_000) return fallback;
  return String(num);
}

export function SelfEmployedTaxCalculator() {
  const searchParams = useSearchParams();

  const initialMode = searchParams.get('mode');
  const initialBasis = searchParams.get('basis');
  const initialRegion = searchParams.get('region');
  const initialSl = searchParams.get('sl');
  const initialPg = searchParams.get('pg');
  const initialClass2 = searchParams.get('class2');
  const initialVat = searchParams.get('vat');

  const [inputMode, setInputMode] = useState<SelfEmployedInputMode>(
    initialMode === 'profit' || initialMode === 'turnover' ? initialMode : 'turnover',
  );
  const [turnover, setTurnover] = useState(() =>
    sanitizeNonNegParam(searchParams.get('turnover'), '38000'),
  );
  const [expenses, setExpenses] = useState(() =>
    sanitizeNonNegParam(searchParams.get('expenses'), '8000'),
  );
  const [expenseMode, setExpenseMode] = useState<SelfEmployedExpenseMode>(
    initialBasis === 'auto' || initialBasis === 'actual' || initialBasis === 'trading-allowance'
      ? initialBasis
      : 'auto',
  );
  const [directProfit, setDirectProfit] = useState(() =>
    sanitizeNonNegParam(searchParams.get('profit'), '30000'),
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
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      selfEmployedPageSchema.safeParse({
        inputMode,
        turnover: turnover.trim() === '' ? '0' : turnover,
        expenses: expenses.trim() === '' ? '0' : expenses,
        directProfit: directProfit.trim() === '' ? '0' : directProfit,
        payeSalary: payeSalary.trim() === '' ? '0' : payeSalary,
        pensionNet: pensionNet.trim() === '' ? '0' : pensionNet,
      }),
    [inputMode, turnover, expenses, directProfit, payeSalary, pensionNet],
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

  function applyPreset(p: PresetScenario) {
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
  }

  function handleReset() {
    setInputMode('turnover');
    setTurnover('38000');
    setExpenses('8000');
    setExpenseMode('auto');
    setDirectProfit('30000');
    setPayeSalary('0');
    setRegion('rUK');
    setUndergradPlan('none');
    setHasPostgradLoan(false);
    setIncludeVoluntaryClass2(false);
    setIsVatRegistered(false);
    setPensionNet('0');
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
                  id="se-turnover"
                  label="Annual self-employed turnover"
                  prefix="£"
                  value={turnover}
                  onChange={setTurnover}
                  hint={
                    isVatRegistered
                      ? 'Enter annual receipts excluding VAT (VAT-registered business).'
                      : 'Total gross self-employment receipts before deducting costs.'
                  }
                  error={fieldErrors.turnover?.[0]}
                />

                <NumberInputField
                  id="se-expenses"
                  label="Allowable business expenses"
                  prefix="£"
                  value={expenses}
                  onChange={setExpenses}
                  hint={
                    expenseMode === 'trading-allowance'
                      ? 'Ignored while £1,000 Trading Allowance is selected.'
                      : expensesExceedTurnover
                        ? 'Expenses exceed turnover: taxable profit is floored at £0.00 (loss relief is separate).'
                        : 'Wholly and exclusively business costs (software, equipment, travel, insurance).'
                  }
                  error={fieldErrors.expenses?.[0]}
                />

                <details className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-2 text-xs text-[#475569]">
                  <summary className="cursor-pointer font-semibold text-[#172033] focus-visible:outline-2 focus-visible:outline-[#005EB8]">
                    What counts as allowable business expenses?
                  </summary>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    {EXPENSE_CATEGORIES.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>

                <SelectField
                  id="se-expense-mode"
                  label="Expenses vs £1,000 Trading Allowance"
                  value={expenseMode}
                  onChange={(val) => setExpenseMode(val as SelfEmployedExpenseMode)}
                  options={[
                    {
                      value: 'auto',
                      label: 'Automatic (pick whichever saves more tax)',
                    },
                    {
                      value: 'actual',
                      label: 'Use actual allowable expenses',
                    },
                    {
                      value: 'trading-allowance',
                      label: 'Claim £1,000 Trading Allowance instead',
                    },
                  ]}
                  hint={
                    showTradingAllowanceHint
                      ? 'Expenses are under £1,000, so Auto applies the £1,000 Trading Allowance for lower taxable profit.'
                      : 'You cannot deduct both actual expenses and the £1,000 Trading Allowance.'
                  }
                />
              </>
            ) : (
              <NumberInputField
                id="se-direct-profit"
                label="Annual taxable self-employed profit"
                prefix="£"
                value={directProfit}
                onChange={setDirectProfit}
                hint="Net profit after allowable expenses or the £1,000 Trading Allowance."
                error={fieldErrors.directProfit?.[0]}
              />
            )}

            <NumberInputField
              id="se-paye-salary"
              label="Optional PAYE employed salary"
              prefix="£"
              value={payeSalary}
              onChange={setPayeSalary}
              hint="For employed and self-employed workers: taxed first under standard 1257L / S1257L; Class 1 NI applies to salary only."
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
              id="se-student-loan"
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
              hint="Self Assessment assesses student loans on combined PAYE + self-employed income."
            />

            <CheckboxField
              id="se-postgrad-loan"
              label="Include Postgraduate Loan (£21,000 threshold, 6%)"
              checked={hasPostgradLoan}
              onChange={setHasPostgradLoan}
            />

            <CheckboxField
              id="se-voluntary-class2"
              label="Include voluntary Class 2 NI if profit < £7,105 (£3.65/week)"
              checked={includeVoluntaryClass2}
              onChange={setIncludeVoluntaryClass2}
              hint={
                result?.class2CreditProtected
                  ? 'Your profit is at least £7,105, so your NI credit is automatic at £0.'
                  : 'Adds £189.80/year (52 × £3.65) when profit is under £7,105 to protect your State Pension record.'
              }
            />

            <CheckboxField
              id="se-vat-registered"
              label="VAT registered business (rolling threshold £90,000)"
              checked={isVatRegistered}
              onChange={setIsVatRegistered}
              hint="UK businesses must register for VAT once taxable turnover exceeds £90,000 in any 12-month period."
            />

            <NumberInputField
              id="se-pension-net"
              label="Optional personal pension paid (net Relief at Source)"
              prefix="£"
              value={pensionNet}
              onChange={setPensionNet}
              hint={
                result && result.pensionGrossPence > 0
                  ? `Grossed up ÷ 0.8 to ${formatPenceAsGbp(result.pensionGrossPence)} (extends basic-rate band; does not reduce Class 4 NI).`
                  : 'Enter cash you pay in; your provider adds 20% basic-rate relief (gross = net ÷ 0.8). Annual allowance £60,000.'
              }
              error={fieldErrors.pensionNet?.[0]}
            />
          </form>
        }
        results={<SelfEmployedResults result={result} isVatRegistered={isVatRegistered} />}
      />
    </div>
  );
}
