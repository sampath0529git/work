'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { z } from 'zod';
import {
  calculateSelfAssessment,
  type AllowanceSelectionMode,
} from '@/lib/calculations/selfAssessmentEngine';
import type { UndergraduatePlan } from '@/lib/calculations/studentLoan';
import { poundsToPence } from '@/lib/formatting/money';
import type { UkTaxRegion } from '@/lib/tax/types';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';
import { SelfAssessmentResults } from './SelfAssessmentResults';

const TAX_CODE_PATTERN = /^(NT|BR|D0|D1|0T|C?S?K\d{1,4}|C?S?\d{1,4}[LMNTY]?)$/i;

const selfAssessmentSchema = z.object({
  region: z.enum(['rUK', 'scotland']),
  taxCode: z
    .string()
    .trim()
    .refine((val) => val === '' || TAX_CODE_PATTERN.test(val), {
      message: 'Enter a valid UK tax code (e.g. 1257L, S1257L, BR, D0, K500) or leave blank',
    }),
  payeSalary: z.coerce
    .number({ message: 'Enter a valid PAYE salary' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  p11dBenefits: z.coerce
    .number({ message: 'Enter a valid benefits figure' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  payeTaxOverride: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 10_000_000),
      { message: 'Leave blank to auto-estimate, or enter a non-negative amount' },
    ),
  cisDeductions: z.coerce
    .number({ message: 'Enter a valid CIS deduction' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  seTurnover: z.coerce
    .number({ message: 'Enter a valid self-employment turnover' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  seExpenses: z.coerce
    .number({ message: 'Enter a valid self-employment expense' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  rentalGross: z.coerce
    .number({ message: 'Enter a valid rental income' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  rentalExpenses: z.coerce
    .number({ message: 'Enter a valid rental expense' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  pensionIncome: z.coerce
    .number({ message: 'Enter a valid pension income' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  otherIncome: z.coerce
    .number({ message: 'Enter a valid other income' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  dividends: z.coerce
    .number({ message: 'Enter a valid dividend figure' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  savings: z.coerce
    .number({ message: 'Enter a valid savings interest figure' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  pensionReliefNet: z.coerce
    .number({ message: 'Enter a valid net pension relief figure' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  giftAidNet: z.coerce
    .number({ message: 'Enter a valid Gift Aid figure' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
  priorPoaPaid: z.coerce
    .number({ message: 'Enter a valid prior Payments on Account figure' })
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'Must be £10,000,000 or less'),
});

interface SaPreset {
  label: string;
  region: UkTaxRegion;
  taxCode: string;
  payeSalary: string;
  p11dBenefits: string;
  payeTaxOverride: string;
  cisDeductions: string;
  seTurnover: string;
  seExpenses: string;
  tradingMode: AllowanceSelectionMode;
  rentalGross: string;
  rentalExpenses: string;
  propertyMode: AllowanceSelectionMode;
  pensionIncome: string;
  otherIncome: string;
  dividends: string;
  savings: string;
  pensionReliefNet: string;
  giftAidNet: string;
  priorPoaPaid: string;
  includeNextYearPoa: boolean;
}

const SA_PRESETS: SaPreset[] = [
  {
    label: 'PAYE + Freelance',
    region: 'rUK',
    taxCode: '',
    payeSalary: '35000',
    p11dBenefits: '0',
    payeTaxOverride: '',
    cisDeductions: '0',
    seTurnover: '30000',
    seExpenses: '5000',
    tradingMode: 'auto',
    rentalGross: '0',
    rentalExpenses: '0',
    propertyMode: 'auto',
    pensionIncome: '0',
    otherIncome: '0',
    dividends: '0',
    savings: '0',
    pensionReliefNet: '0',
    giftAidNet: '0',
    priorPoaPaid: '0',
    includeNextYearPoa: true,
  },
  {
    label: 'Landlord + PAYE',
    region: 'rUK',
    taxCode: '',
    payeSalary: '42000',
    p11dBenefits: '0',
    payeTaxOverride: '',
    cisDeductions: '0',
    seTurnover: '0',
    seExpenses: '0',
    tradingMode: 'auto',
    rentalGross: '18000',
    rentalExpenses: '3500',
    propertyMode: 'auto',
    pensionIncome: '0',
    otherIncome: '0',
    dividends: '2500',
    savings: '1200',
    pensionReliefNet: '0',
    giftAidNet: '0',
    priorPoaPaid: '0',
    includeNextYearPoa: true,
  },
  {
    label: 'CIS Subcontractor',
    region: 'rUK',
    taxCode: '',
    payeSalary: '0',
    p11dBenefits: '0',
    payeTaxOverride: '',
    cisDeductions: '7500',
    seTurnover: '45000',
    seExpenses: '6500',
    tradingMode: 'auto',
    rentalGross: '0',
    rentalExpenses: '0',
    propertyMode: 'auto',
    pensionIncome: '0',
    otherIncome: '0',
    dividends: '0',
    savings: '0',
    pensionReliefNet: '0',
    giftAidNet: '0',
    priorPoaPaid: '0',
    includeNextYearPoa: true,
  },
];

export function SelfAssessmentTaxCalculator() {
  const searchParams = useSearchParams();
  const initialPreset = SA_PRESETS[0];

  const [region, setRegion] = useState<UkTaxRegion>(
    searchParams.get('reg') === 'scotland' ? 'scotland' : initialPreset.region,
  );
  const [taxCode, setTaxCode] = useState<string>(searchParams.get('tc') ?? initialPreset.taxCode);
  const [payeSalary, setPayeSalary] = useState<string>(
    searchParams.get('paye') ?? initialPreset.payeSalary,
  );
  const [p11dBenefits, setP11dBenefits] = useState<string>(
    searchParams.get('p11d') ?? initialPreset.p11dBenefits,
  );
  const [payeTaxOverride, setPayeTaxOverride] = useState<string>(
    searchParams.get('ptax') ?? initialPreset.payeTaxOverride,
  );
  const [cisDeductions, setCisDeductions] = useState<string>(
    searchParams.get('cis') ?? initialPreset.cisDeductions,
  );
  const [seTurnover, setSeTurnover] = useState<string>(
    searchParams.get('set') ?? initialPreset.seTurnover,
  );
  const [seExpenses, setSeExpenses] = useState<string>(
    searchParams.get('see') ?? initialPreset.seExpenses,
  );
  const [tradingMode, setTradingMode] = useState<AllowanceSelectionMode>(
    (searchParams.get('tm') as AllowanceSelectionMode) || initialPreset.tradingMode,
  );
  const [rentalGross, setRentalGross] = useState<string>(
    searchParams.get('rg') ?? initialPreset.rentalGross,
  );
  const [rentalExpenses, setRentalExpenses] = useState<string>(
    searchParams.get('re') ?? initialPreset.rentalExpenses,
  );
  const [propertyMode, setPropertyMode] = useState<AllowanceSelectionMode>(
    (searchParams.get('pm') as AllowanceSelectionMode) || initialPreset.propertyMode,
  );
  const [pensionIncome, setPensionIncome] = useState<string>(
    searchParams.get('pinc') ?? initialPreset.pensionIncome,
  );
  const [otherIncome, setOtherIncome] = useState<string>(
    searchParams.get('oth') ?? initialPreset.otherIncome,
  );
  const [dividends, setDividends] = useState<string>(
    searchParams.get('div') ?? initialPreset.dividends,
  );
  const [savings, setSavings] = useState<string>(searchParams.get('sav') ?? initialPreset.savings);
  const [pensionReliefNet, setPensionReliefNet] = useState<string>(
    searchParams.get('pen') ?? initialPreset.pensionReliefNet,
  );
  const [giftAidNet, setGiftAidNet] = useState<string>(
    searchParams.get('ga') ?? initialPreset.giftAidNet,
  );
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>(
    (searchParams.get('sl') as UndergraduatePlan) || 'none',
  );
  const [hasPostgradLoan, setHasPostgradLoan] = useState<boolean>(searchParams.get('pg') === '1');
  const [includeVoluntaryClass2, setIncludeVoluntaryClass2] = useState<boolean>(
    searchParams.get('c2') === '1',
  );
  const [priorPoaPaid, setPriorPoaPaid] = useState<string>(
    searchParams.get('poa') ?? initialPreset.priorPoaPaid,
  );
  const [includeNextYearPoa, setIncludeNextYearPoa] = useState<boolean>(
    searchParams.get('npoa') !== '0',
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      selfAssessmentSchema.safeParse({
        region,
        taxCode,
        payeSalary,
        p11dBenefits,
        payeTaxOverride,
        cisDeductions,
        seTurnover,
        seExpenses,
        rentalGross,
        rentalExpenses,
        pensionIncome,
        otherIncome,
        dividends,
        savings,
        pensionReliefNet,
        giftAidNet,
        priorPoaPaid,
      }),
    [
      region,
      taxCode,
      payeSalary,
      p11dBenefits,
      payeTaxOverride,
      cisDeductions,
      seTurnover,
      seExpenses,
      rentalGross,
      rentalExpenses,
      pensionIncome,
      otherIncome,
      dividends,
      savings,
      pensionReliefNet,
      giftAidNet,
      priorPoaPaid,
    ],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateSelfAssessment({
      taxYearId: '2026-27',
      region: d.region,
      taxCode: d.taxCode || undefined,
      payeSalaryPence: poundsToPence(d.payeSalary),
      taxableBenefitsP11dPence: poundsToPence(d.p11dBenefits),
      payeTaxAlreadyPaidPence:
        d.payeTaxOverride !== '' ? poundsToPence(Number(d.payeTaxOverride)) : undefined,
      cisDeductionsPence: poundsToPence(d.cisDeductions),
      selfEmploymentTurnoverPence: poundsToPence(d.seTurnover),
      selfEmploymentExpensesPence: poundsToPence(d.seExpenses),
      tradingAllowanceMode: tradingMode,
      rentalGrossIncomePence: poundsToPence(d.rentalGross),
      rentalExpensesPence: poundsToPence(d.rentalExpenses),
      propertyAllowanceMode: propertyMode,
      pensionIncomePence: poundsToPence(d.pensionIncome),
      otherTaxableIncomePence: poundsToPence(d.otherIncome),
      dividendIncomePence: poundsToPence(d.dividends),
      savingsInterestPence: poundsToPence(d.savings),
      pensionReliefAtSourceNetPence: poundsToPence(d.pensionReliefNet),
      giftAidNetPence: poundsToPence(d.giftAidNet),
      undergradPlan,
      hasPostgradLoan,
      includeVoluntaryClass2,
      priorPaymentsOnAccountPaidPence: poundsToPence(d.priorPoaPaid),
      includeNextYearPaymentsOnAccount: includeNextYearPoa,
    });
  }, [
    parsed,
    tradingMode,
    propertyMode,
    undergradPlan,
    hasPostgradLoan,
    includeVoluntaryClass2,
    includeNextYearPoa,
  ]);

  function applyPreset(p: SaPreset) {
    setRegion(p.region);
    setTaxCode(p.taxCode);
    setPayeSalary(p.payeSalary);
    setP11dBenefits(p.p11dBenefits);
    setPayeTaxOverride(p.payeTaxOverride);
    setCisDeductions(p.cisDeductions);
    setSeTurnover(p.seTurnover);
    setSeExpenses(p.seExpenses);
    setTradingMode(p.tradingMode);
    setRentalGross(p.rentalGross);
    setRentalExpenses(p.rentalExpenses);
    setPropertyMode(p.propertyMode);
    setPensionIncome(p.pensionIncome);
    setOtherIncome(p.otherIncome);
    setDividends(p.dividends);
    setSavings(p.savings);
    setPensionReliefNet(p.pensionReliefNet);
    setGiftAidNet(p.giftAidNet);
    setPriorPoaPaid(p.priorPoaPaid);
    setIncludeNextYearPoa(p.includeNextYearPoa);
    setUndergradPlan('none');
    setHasPostgradLoan(false);
    setIncludeVoluntaryClass2(false);
  }

  async function handleCopyShareUrl() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('reg', region);
    if (taxCode.trim()) url.searchParams.set('tc', taxCode.trim());
    else url.searchParams.delete('tc');
    url.searchParams.set('paye', payeSalary);
    url.searchParams.set('set', seTurnover);
    url.searchParams.set('see', seExpenses);
    url.searchParams.set('rg', rentalGross);
    url.searchParams.set('re', rentalExpenses);
    url.searchParams.set('div', dividends);
    url.searchParams.set('sav', savings);
    url.searchParams.set('sl', undergradPlan);
    url.searchParams.set('npoa', includeNextYearPoa ? '1' : '0');
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]"
        >
          <FormHeaderBar onReset={() => applyPreset(SA_PRESETS[0])} />

          {/* Scenario Presets */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#475569]">Quick scenarios</span>
            <div className="flex flex-wrap gap-2">
              {SA_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="min-h-[34px] whitespace-nowrap shrink-0 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1 text-xs font-medium text-[#172033] transition-colors hover:border-[#005EB8] hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <SegmentedToggle
            label="Tax region"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'rUK', label: 'England, Wales & NI' },
              { value: 'scotland', label: 'Scotland' },
            ]}
          />

          <div className="space-y-1.5">
            <label htmlFor="sa-tax-code" className="block text-sm font-medium text-[#172033]">
              UK Tax Code (optional)
            </label>
            <input
              id="sa-tax-code"
              type="text"
              value={taxCode}
              onChange={(e) => setTaxCode(e.target.value)}
              placeholder={region === 'scotland' ? 'S1257L (default)' : '1257L (default)'}
              aria-invalid={Boolean(fieldErrors.taxCode?.[0])}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#172033] focus:border-[#005EB8] focus:outline-none"
            />
            {fieldErrors.taxCode?.[0] && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {fieldErrors.taxCode[0]}
              </p>
            )}
          </div>

          {/* 1. Self-Employment */}
          <fieldset className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <legend className="text-xs font-bold uppercase tracking-wide text-[#006B4E]">
              1. Self-Employment Income
            </legend>
            <NumberInputField
              id="sa-se-turnover"
              label="Annual self-employment turnover"
              prefix="£"
              value={seTurnover}
              onChange={setSeTurnover}
              error={fieldErrors.seTurnover?.[0]}
            />
            <NumberInputField
              id="sa-se-expenses"
              label="Allowable business expenses"
              prefix="£"
              value={seExpenses}
              onChange={setSeExpenses}
              error={fieldErrors.seExpenses?.[0]}
            />
            <SegmentedToggle
              label="Trading Allowance (£1,000)"
              value={tradingMode}
              onChange={setTradingMode}
              options={[
                { value: 'auto', label: 'Auto (best)' },
                { value: 'actual', label: 'Actual' },
                { value: 'allowance', label: '£1k Allowance' },
              ]}
            />
          </fieldset>

          {/* 2. Employment (PAYE & CIS) */}
          <fieldset className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <legend className="text-xs font-bold uppercase tracking-wide text-[#006B4E]">
              2. Employment (PAYE) &amp; CIS
            </legend>
            <NumberInputField
              id="sa-paye-salary"
              label="PAYE gross salary (P60)"
              prefix="£"
              value={payeSalary}
              onChange={setPayeSalary}
              error={fieldErrors.payeSalary?.[0]}
            />
            <NumberInputField
              id="sa-p11d"
              label="Taxable employment benefits (P11D)"
              prefix="£"
              value={p11dBenefits}
              onChange={setP11dBenefits}
              error={fieldErrors.p11dBenefits?.[0]}
            />
            <div className="space-y-1.5">
              <label htmlFor="sa-paye-tax" className="block text-sm font-medium text-[#172033]">
                PAYE tax already paid (optional override)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-[#475569]">
                  £
                </span>
                <input
                  id="sa-paye-tax"
                  type="text"
                  inputMode="decimal"
                  value={payeTaxOverride}
                  onChange={(e) => setPayeTaxOverride(e.target.value)}
                  placeholder="Auto-estimated from salary"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 pl-7 pr-3 font-mono text-sm tabular-nums text-[#172033] focus:border-[#005EB8] focus:outline-none"
                />
              </div>
              {fieldErrors.payeTaxOverride?.[0] && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {fieldErrors.payeTaxOverride[0]}
                </p>
              )}
            </div>
            <NumberInputField
              id="sa-cis"
              label="CIS deductions suffered at source"
              prefix="£"
              value={cisDeductions}
              onChange={setCisDeductions}
              error={fieldErrors.cisDeductions?.[0]}
            />
          </fieldset>

          {/* 3. Property, Pensions, Dividends & Savings */}
          <fieldset className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <legend className="text-xs font-bold uppercase tracking-wide text-[#006B4E]">
              3. Rental Property, Pensions &amp; Investments
            </legend>
            <NumberInputField
              id="sa-rental-gross"
              label="Gross property rental income"
              prefix="£"
              value={rentalGross}
              onChange={setRentalGross}
              error={fieldErrors.rentalGross?.[0]}
            />
            <NumberInputField
              id="sa-rental-expenses"
              label="Allowable property expenses"
              prefix="£"
              value={rentalExpenses}
              onChange={setRentalExpenses}
              error={fieldErrors.rentalExpenses?.[0]}
            />
            <SegmentedToggle
              label="Property Allowance (£1,000)"
              value={propertyMode}
              onChange={setPropertyMode}
              options={[
                { value: 'auto', label: 'Auto (best)' },
                { value: 'actual', label: 'Actual' },
                { value: 'allowance', label: '£1k Allowance' },
              ]}
            />
            <NumberInputField
              id="sa-pension-income"
              label="Taxable State / private pension income"
              prefix="£"
              value={pensionIncome}
              onChange={setPensionIncome}
              error={fieldErrors.pensionIncome?.[0]}
            />
            <NumberInputField
              id="sa-dividends"
              label="Dividend income (outside ISA)"
              prefix="£"
              value={dividends}
              onChange={setDividends}
              hint="2026/27: £500 allowance, then 10.75% / 35.75% / 39.35%."
              error={fieldErrors.dividends?.[0]}
            />
            <NumberInputField
              id="sa-savings"
              label="Savings interest (outside ISA)"
              prefix="£"
              value={savings}
              onChange={setSavings}
              hint="Personal Savings Allowance: £1,000 basic / £500 higher."
              error={fieldErrors.savings?.[0]}
            />
          </fieldset>

          {/* 4. Reliefs, Student Loans, NI & Payments on Account */}
          <fieldset className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <legend className="text-xs font-bold uppercase tracking-wide text-[#006B4E]">
              4. Reliefs, Student Loans &amp; Payments on Account
            </legend>
            <NumberInputField
              id="sa-pension-relief"
              label="Personal pension contributions paid (net cash)"
              prefix="£"
              value={pensionReliefNet}
              onChange={setPensionReliefNet}
              hint="Grossed up ÷ 0.8 to extend your basic-rate band and reduce Adjusted Net Income."
              error={fieldErrors.pensionReliefNet?.[0]}
            />
            <NumberInputField
              id="sa-gift-aid"
              label="Gift Aid charity donations (net cash)"
              prefix="£"
              value={giftAidNet}
              onChange={setGiftAidNet}
              error={fieldErrors.giftAidNet?.[0]}
            />
            <SelectField
              id="sa-sl"
              label="Student loan plan"
              value={undergradPlan}
              onChange={(v) => setUndergradPlan(v as UndergraduatePlan)}
              options={[
                { value: 'none', label: 'None' },
                { value: 'plan1', label: 'Plan 1 (9% over £26,900)' },
                { value: 'plan2', label: 'Plan 2 (9% over £29,385)' },
                { value: 'plan4', label: 'Plan 4 Scotland (9% over £33,795)' },
                { value: 'plan5', label: 'Plan 5 (9% over £25,000)' },
              ]}
            />
            <CheckboxField
              id="sa-pg"
              label="Postgraduate Loan (6% over £21,000)"
              checked={hasPostgradLoan}
              onChange={setHasPostgradLoan}
            />
            <CheckboxField
              id="sa-class2"
              label="Voluntary Class 2 NI (£3.65/wk) if SE profits < £7,105"
              checked={includeVoluntaryClass2}
              onChange={setIncludeVoluntaryClass2}
            />
            <NumberInputField
              id="sa-prior-poa"
              label="Payments on Account already paid toward 2026/27"
              prefix="£"
              value={priorPoaPaid}
              onChange={setPriorPoaPaid}
              hint="Subtracted from your total liability to compute your Balancing Payment or Refund."
              error={fieldErrors.priorPoaPaid?.[0]}
            />
            <CheckboxField
              id="sa-next-poa"
              label="Project 2027/28 Payments on Account (if bill > £1,000)"
              checked={includeNextYearPoa}
              onChange={setIncludeNextYearPoa}
            />
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-medium text-[#172033] transition-colors hover:border-[#005EB8] hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {copiedLink ? (
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
              ) : (
                <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span>{copiedLink ? 'Share link copied' : 'Copy share link'}</span>
            </button>
            <p className="inline-flex items-center gap-1 text-[11px] text-[#475569]">
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
              <span>Calculated locally in browser</span>
            </p>
          </div>
        </form>
      }
      results={<SelfAssessmentResults result={result} />}
    />
  );
}
