'use client';

import { Check, ChevronDown, ChevronUp, Link2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateStatutoryRedundancy,
  type RedundancyJurisdiction,
  type RedundancyPayInputMode,
} from '@/lib/calculations/statutoryPay';
import { poundsToPence } from '@/lib/formatting/money';
import { redundancySchema } from '@/lib/validation/calculators';
import {
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
} from './FormFields';
import { RedundancyResults } from './RedundancyResults';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

interface RedundancyPreset {
  label: string;
  jurisdiction: RedundancyJurisdiction;
  payInputMode: RedundancyPayInputMode;
  age: string;
  years: string;
  payAmount: string;
  enhancedPay: string;
}

const PRESETS: RedundancyPreset[] = [
  {
    label: 'Age 44 · 8 yrs · £680/wk',
    jurisdiction: 'gb',
    payInputMode: 'weekly',
    age: '44',
    years: '8',
    payAmount: '680',
    enhancedPay: '0',
  },
  {
    label: 'Age 45 · 12 yrs · £800/wk (Capped)',
    jurisdiction: 'gb',
    payInputMode: 'weekly',
    age: '45',
    years: '12',
    payAmount: '800',
    enhancedPay: '0',
  },
  {
    label: 'Max Payout (Age 61+ · 20 yrs)',
    jurisdiction: 'gb',
    payInputMode: 'weekly',
    age: '61',
    years: '20',
    payAmount: '900',
    enhancedPay: '0',
  },
  {
    label: 'Under 2 Years (Ineligible)',
    jurisdiction: 'gb',
    payInputMode: 'weekly',
    age: '32',
    years: '1',
    payAmount: '550',
    enhancedPay: '0',
  },
  {
    label: 'Northern Ireland (£783/wk)',
    jurisdiction: 'ni',
    payInputMode: 'weekly',
    age: '45',
    years: '12',
    payAmount: '820',
    enhancedPay: '0',
  },
];

function getInitialParam(
  params: Readonly<URLSearchParams>,
  key: string,
  fallback: string,
): string {
  const val = params.get(key);
  return val !== null && val.trim() !== '' ? val : fallback;
}

export function RedundancyCalculator() {
  const searchParams = useSearchParams();

  const initialJurisdiction: RedundancyJurisdiction =
    searchParams.get('region') === 'ni' ? 'ni' : 'gb';
  const rawMode = searchParams.get('mode');
  const initialMode: RedundancyPayInputMode =
    rawMode === 'twelve-week-total' || rawMode === 'monthly' || rawMode === 'annual'
      ? rawMode
      : 'weekly';

  const [jurisdiction, setJurisdiction] = useState<RedundancyJurisdiction>(initialJurisdiction);
  const [payInputMode, setPayInputMode] = useState<RedundancyPayInputMode>(initialMode);
  const [age, setAge] = useState(() => getInitialParam(searchParams, 'age', '44'));
  const [years, setYears] = useState(() => getInitialParam(searchParams, 'years', '8'));
  const [payAmount, setPayAmount] = useState(() => getInitialParam(searchParams, 'pay', '680'));
  const [showPackageOptions, setShowPackageOptions] = useState(false);
  const [enhancedPay, setEnhancedPay] = useState('0');
  const [noticePay, setNoticePay] = useState('0');
  const [holidayPay, setHolidayPay] = useState('0');
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      redundancySchema.safeParse({
        ageAtDismissal: age,
        completeYearsOfService: years,
        grossWeeklyPay: payAmount,
        payInputMode,
        jurisdiction,
        contractualEnhancedPay: enhancedPay,
        noticePay,
        holidayPay,
      }),
    [age, years, payAmount, payInputMode, jurisdiction, enhancedPay, noticePay, holidayPay],
  );

  const fieldErrors = useMemo(() => {
    if (parsed.success) return {};
    const map: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const pathKey = String(issue.path[0] ?? 'form');
      if (!map[pathKey]) map[pathKey] = issue.message;
    }
    return map;
  }, [parsed]);

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateStatutoryRedundancy({
      ageAtDismissal: d.ageAtDismissal,
      completeYearsOfService: d.completeYearsOfService,
      grossWeeklyPayPence: poundsToPence(d.grossWeeklyPay),
      payInputMode: d.payInputMode,
      payInputAmountPence: poundsToPence(d.grossWeeklyPay),
      jurisdiction: d.jurisdiction,
      contractualEnhancedPayPence: poundsToPence(d.contractualEnhancedPay),
      noticePayPence: poundsToPence(d.noticePay),
      holidayPayPence: poundsToPence(d.holidayPay),
    });
  }, [parsed]);

  function applyPreset(preset: RedundancyPreset) {
    setJurisdiction(preset.jurisdiction);
    setPayInputMode(preset.payInputMode);
    setAge(preset.age);
    setYears(preset.years);
    setPayAmount(preset.payAmount);
    setEnhancedPay(preset.enhancedPay);
    setNoticePay('0');
    setHolidayPay('0');
  }

  function handleReset() {
    applyPreset(PRESETS[0]);
    setShowPackageOptions(false);
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const qs = new URLSearchParams({
      region: jurisdiction,
      mode: payInputMode,
      age,
      years,
      pay: payAmount,
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}?${qs.toString()}`;
    window.history.replaceState(null, '', `?${qs.toString()}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked in sandboxed iframe
    }
  }

  const payLabel =
    payInputMode === 'twelve-week-total'
      ? 'Total gross pay over last 12 weeks (before tax)'
      : payInputMode === 'monthly'
        ? 'Gross monthly salary (before tax)'
        : payInputMode === 'annual'
          ? 'Gross annual salary (before tax)'
          : 'Average gross weekly pay (12 weeks before notice)';

  const payHint =
    jurisdiction === 'ni'
      ? 'Converted to weekly average and capped at the 2026/27 Northern Ireland limit of £783/week.'
      : 'Converted to weekly average and capped at the 2026/27 GB statutory limit of £751/week.';

  return (
    <div className="space-y-5">
      {/* Quick Scenario Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
          Quick examples:
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => applyPreset(preset)}
            className="min-h-[44px] rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#007958] hover:bg-[#FAFBFD] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <TwoColumnCalculatorGrid
        form={
          <form
            onSubmit={(e) => e.preventDefault()}
            className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
          >
            <FormHeaderBar onReset={handleReset} />

            <SegmentedToggle
              label="UK Jurisdiction (Weekly Pay Cap)"
              value={jurisdiction}
              onChange={setJurisdiction}
              options={[
                { value: 'gb', label: 'Great Britain (£751/wk)' },
                { value: 'ni', label: 'Northern Ireland (£783/wk)' },
              ]}
            />

            <NumberInputField
              id="red-age"
              label="Age at redundancy date"
              value={age}
              onChange={setAge}
              step="1"
              min={16}
              max={90}
              error={fieldErrors.ageAtDismissal}
              hint="Age bands: 0.5x under 22, 1.0x aged 22–40, and 1.5x aged 41 or over."
            />

            <NumberInputField
              id="red-years"
              label="Complete years of continuous service"
              value={years}
              onChange={setYears}
              step="1"
              min={0}
              max={60}
              error={fieldErrors.completeYearsOfService}
              hint="Minimum 2 complete years required; maximum 20 most recent years count."
            />

            <SegmentedToggle
              label="How do you want to enter your gross pay?"
              value={payInputMode}
              onChange={setPayInputMode}
              options={[
                { value: 'weekly', label: 'Weekly Pay' },
                { value: 'twelve-week-total', label: '12-Wk Total' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'annual', label: 'Annual' },
              ]}
            />

            <NumberInputField
              id="red-pay"
              label={payLabel}
              prefix="£"
              value={payAmount}
              onChange={setPayAmount}
              min={0}
              error={fieldErrors.grossWeeklyPay}
              hint={payHint}
            />

            {/* Optional Contractual / PILON / Holiday Pay Section */}
            <div className="border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                onClick={() => setShowPackageOptions((prev) => !prev)}
                aria-expanded={showPackageOptions}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-xs font-semibold text-[#005EB8] hover:text-[#004A94]"
              >
                <span>Compare Enhanced Offer, Notice Pay (PILON) &amp; £30k Tax Limit</span>
                {showPackageOptions ? (
                  <ChevronUp aria-hidden="true" className="h-4 w-4 shrink-0" />
                ) : (
                  <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0" />
                )}
              </button>

              {showPackageOptions && (
                <div className="mt-3 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3.5">
                  <NumberInputField
                    id="red-enhanced"
                    label="Enhanced / contractual redundancy offer (optional)"
                    prefix="£"
                    value={enhancedPay}
                    onChange={setEnhancedPay}
                    min={0}
                    error={fieldErrors.contractualEnhancedPay}
                    hint="Checks £30,000 HMRC tax-free limit if your employer pays more than statutory."
                  />
                  <NumberInputField
                    id="red-notice"
                    label="Payment in Lieu of Notice — PILON (optional)"
                    prefix="£"
                    value={noticePay}
                    onChange={setNoticePay}
                    min={0}
                    error={fieldErrors.noticePay}
                    hint="Notice pay is taxed as normal employment income (not part of the £30k exemption)."
                  />
                  <NumberInputField
                    id="red-holiday"
                    label="Accrued unused holiday pay (optional)"
                    prefix="£"
                    value={holidayPay}
                    onChange={setHolidayPay}
                    min={0}
                    error={fieldErrors.holidayPay}
                    hint="Unused statutory holiday paid on termination is subject to PAYE tax and NI."
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-[#005EB8]"
              >
                {copiedLink ? (
                  <>
                    <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                    <span>Share link copied to clipboard</span>
                  </>
                ) : (
                  <>
                    <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Copy shareable calculation link</span>
                  </>
                )}
              </button>
            </div>
          </form>
        }
        results={<RedundancyResults result={result} />}
      />
    </div>
  );
}
