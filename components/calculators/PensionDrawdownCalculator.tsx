'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateCappedDrawdownBasis,
  calculatePensionDrawdown,
  type DrawdownWithdrawalMode,
} from '@/lib/calculations/pensionDrawdown';
import { poundsToPence } from '@/lib/formatting/money';
import type { UkTaxRegion } from '@/lib/tax/types';
import { cappedDrawdownSchema, pensionDrawdownSchema } from '@/lib/validation/calculators';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
} from './FormFields';
import {
  type DrawdownCalculatorMode,
  PensionDrawdownResults,
} from './PensionDrawdownResults';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

interface DrawdownPreset {
  label: string;
  mode: DrawdownCalculatorMode;
  startingPot: string;
  takeLumpSum: boolean;
  withdrawalMode: DrawdownWithdrawalMode;
  annualWithdrawalGross: string;
  withdrawalPercentOfPot: string;
  annualGrowthPercent: string;
  annualFeePercent: string;
  annualInflationPercent: string;
  startAge: string;
  projectionYears: string;
  includeStatePension: boolean;
  otherAnnualIncome: string;
  region: UkTaxRegion;
  gadRate: string;
  cappedPct: string;
}

const DRAWDOWN_PRESETS: DrawdownPreset[] = [
  {
    label: '£250k Standard',
    mode: 'flexi-access',
    startingPot: '250000',
    takeLumpSum: true,
    withdrawalMode: 'inflation-adjusted',
    annualWithdrawalGross: '15000',
    withdrawalPercentOfPot: '4',
    annualGrowthPercent: '4.5',
    annualFeePercent: '0.5',
    annualInflationPercent: '2',
    startAge: '65',
    projectionYears: '25',
    includeStatePension: false,
    otherAnnualIncome: '0',
    region: 'rUK',
    gadRate: '55',
    cappedPct: '150',
  },
  {
    label: '4% Rule (£100k)',
    mode: 'flexi-access',
    startingPot: '100000',
    takeLumpSum: false,
    withdrawalMode: 'percentage',
    annualWithdrawalGross: '4000',
    withdrawalPercentOfPot: '4',
    annualGrowthPercent: '4.5',
    annualFeePercent: '0.5',
    annualInflationPercent: '2',
    startAge: '65',
    projectionYears: '30',
    includeStatePension: false,
    otherAnnualIncome: '0',
    region: 'rUK',
    gadRate: '55',
    cappedPct: '150',
  },
  {
    label: '£500k + State Pension',
    mode: 'flexi-access',
    startingPot: '500000',
    takeLumpSum: true,
    withdrawalMode: 'inflation-adjusted',
    annualWithdrawalGross: '20000',
    withdrawalPercentOfPot: '4',
    annualGrowthPercent: '4.5',
    annualFeePercent: '0.5',
    annualInflationPercent: '2',
    startAge: '66',
    projectionYears: '25',
    includeStatePension: true,
    otherAnnualIncome: '12547.60',
    region: 'rUK',
    gadRate: '55',
    cappedPct: '150',
  },
  {
    label: '£1.5M LSA Cap',
    mode: 'flexi-access',
    startingPot: '1500000',
    takeLumpSum: true,
    withdrawalMode: 'inflation-adjusted',
    annualWithdrawalGross: '45000',
    withdrawalPercentOfPot: '4',
    annualGrowthPercent: '4.5',
    annualFeePercent: '0.5',
    annualInflationPercent: '2',
    startAge: '65',
    projectionYears: '25',
    includeStatePension: false,
    otherAnnualIncome: '0',
    region: 'rUK',
    gadRate: '55',
    cappedPct: '150',
  },
  {
    label: 'Capped GAD 150%',
    mode: 'capped-gad',
    startingPot: '100000',
    takeLumpSum: true,
    withdrawalMode: 'inflation-adjusted',
    annualWithdrawalGross: '15000',
    withdrawalPercentOfPot: '4',
    annualGrowthPercent: '4.5',
    annualFeePercent: '0.5',
    annualInflationPercent: '2',
    startAge: '65',
    projectionYears: '25',
    includeStatePension: false,
    otherAnnualIncome: '0',
    region: 'rUK',
    gadRate: '55',
    cappedPct: '150',
  },
];

function sanitizeNumericQuery(
  raw: string | null,
  fallback: string,
  min: number,
  max: number,
): string {
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
  return String(parsed);
}

export function PensionDrawdownCalculator() {
  const searchParams = useSearchParams();
  const qpMode = searchParams.get('mode');
  const qpRegion = searchParams.get('region');
  const qpWMode = searchParams.get('wmode');

  const [mode, setMode] = useState<DrawdownCalculatorMode>(
    qpMode === 'capped-gad' ? 'capped-gad' : 'flexi-access',
  );
  const [startingPot, setStartingPot] = useState(() =>
    sanitizeNumericQuery(searchParams.get('pot'), '250000', 0, 10_000_000),
  );
  const [takeLumpSum, setTakeLumpSum] = useState(searchParams.get('lump') !== '0');
  const [withdrawalMode, setWithdrawalMode] = useState<DrawdownWithdrawalMode>(
    qpWMode === 'fixed' || qpWMode === 'percentage' ? qpWMode : 'inflation-adjusted',
  );
  const [annualWithdrawalGross, setAnnualWithdrawalGross] = useState(() =>
    sanitizeNumericQuery(searchParams.get('draw'), '15000', 0, 10_000_000),
  );
  const [withdrawalPercentOfPot, setWithdrawalPercentOfPot] = useState('4');
  const [annualGrowthPercent, setAnnualGrowthPercent] = useState(() =>
    sanitizeNumericQuery(searchParams.get('growth'), '4.5', -100, 50),
  );
  const [annualFeePercent, setAnnualFeePercent] = useState(() =>
    sanitizeNumericQuery(searchParams.get('fee'), '0.5', 0, 10),
  );
  const [annualInflationPercent, setAnnualInflationPercent] = useState(() =>
    sanitizeNumericQuery(searchParams.get('inflation'), '2', 0, 100),
  );
  const [startAge, setStartAge] = useState(() =>
    sanitizeNumericQuery(searchParams.get('age'), '65', 55, 95),
  );
  const [projectionYears, setProjectionYears] = useState(() =>
    sanitizeNumericQuery(searchParams.get('years'), '25', 1, 50),
  );
  const [includeStatePension, setIncludeStatePension] = useState(false);
  const [otherAnnualIncome, setOtherAnnualIncome] = useState('0');
  const [region, setRegion] = useState<UkTaxRegion>(
    qpRegion === 'scotland' ? 'scotland' : 'rUK',
  );

  // Capped Drawdown (GAD) inputs
  const [gadRate, setGadRate] = useState('55');
  const [cappedPct, setCappedPct] = useState('150');
  const [referenceGiltYield, setReferenceGiltYield] = useState('4.25');

  const [copiedLink, setCopiedLink] = useState(false);

  const effectiveOtherIncome = useMemo(() => {
    const trimmed = otherAnnualIncome.trim();
    if (trimmed === '') return '';
    const baseOther = Number(trimmed);
    if (!Number.isFinite(baseOther) || baseOther < 0) return trimmed;
    if (!includeStatePension) return trimmed;
    // Avoid double counting if 12547.60 was entered directly
    return trimmed === '12547.60'
      ? '12547.60'
      : String(Number((baseOther + 12547.6).toFixed(2)));
  }, [otherAnnualIncome, includeStatePension]);

  const flexiParsed = useMemo(
    () =>
      pensionDrawdownSchema.safeParse({
        startingPot,
        takeTaxFreeLumpSum25Percent: takeLumpSum,
        withdrawalMode,
        annualWithdrawalGross: withdrawalMode === 'percentage' ? '0' : annualWithdrawalGross,
        withdrawalPercentOfPot: withdrawalMode === 'percentage' ? withdrawalPercentOfPot : '4',
        annualGrowthPercent,
        annualFeePercent,
        annualInflationPercent,
        otherAnnualTaxableIncome: effectiveOtherIncome,
        startAge,
        projectionYears,
        region,
      }),
    [
      startingPot,
      takeLumpSum,
      withdrawalMode,
      annualWithdrawalGross,
      withdrawalPercentOfPot,
      annualGrowthPercent,
      annualFeePercent,
      annualInflationPercent,
      effectiveOtherIncome,
      startAge,
      projectionYears,
      region,
    ],
  );

  const flexiResult = useMemo(() => {
    if (!flexiParsed.success) return null;
    const d = flexiParsed.data;
    return calculatePensionDrawdown({
      startingPotPence: poundsToPence(d.startingPot),
      takeTaxFreeLumpSum25Percent: d.takeTaxFreeLumpSum25Percent,
      withdrawalMode: d.withdrawalMode,
      annualWithdrawalGrossPence: poundsToPence(d.annualWithdrawalGross),
      withdrawalPercentOfPot: d.withdrawalPercentOfPot,
      annualGrowthPercent: d.annualGrowthPercent,
      annualFeePercent: d.annualFeePercent,
      annualInflationPercent: d.annualInflationPercent,
      otherAnnualTaxableIncomePence: poundsToPence(d.otherAnnualTaxableIncome),
      startAge: d.startAge,
      projectionYears: d.projectionYears,
      region: d.region,
    });
  }, [flexiParsed]);

  const cappedParsed = useMemo(
    () =>
      cappedDrawdownSchema.safeParse({
        totalFund: startingPot,
        takeTaxFreeLumpSum25Percent: takeLumpSum,
        gadRatePerThousandPounds: gadRate,
        drawdownPercentage: cappedPct,
        otherAnnualTaxableIncome: effectiveOtherIncome,
        region,
      }),
    [startingPot, takeLumpSum, gadRate, cappedPct, effectiveOtherIncome, region],
  );

  const cappedResult = useMemo(() => {
    if (!cappedParsed.success) return null;
    const d = cappedParsed.data;
    return calculateCappedDrawdownBasis({
      totalFundPence: poundsToPence(d.totalFund),
      takeTaxFreeLumpSum25Percent: d.takeTaxFreeLumpSum25Percent,
      gadRatePerThousandPounds: d.gadRatePerThousandPounds,
      drawdownPercentage: d.drawdownPercentage,
      otherAnnualTaxableIncomePence: poundsToPence(d.otherAnnualTaxableIncome),
      region: d.region,
    });
  }, [cappedParsed]);

  const flexiErrors = flexiParsed.success ? {} : flexiParsed.error.flatten().fieldErrors;
  const cappedErrors = cappedParsed.success ? {} : cappedParsed.error.flatten().fieldErrors;

  function applyPreset(preset: DrawdownPreset) {
    setMode(preset.mode);
    setStartingPot(preset.startingPot);
    setTakeLumpSum(preset.takeLumpSum);
    setWithdrawalMode(preset.withdrawalMode);
    setAnnualWithdrawalGross(preset.annualWithdrawalGross);
    setWithdrawalPercentOfPot(preset.withdrawalPercentOfPot);
    setAnnualGrowthPercent(preset.annualGrowthPercent);
    setAnnualFeePercent(preset.annualFeePercent);
    setAnnualInflationPercent(preset.annualInflationPercent);
    setStartAge(preset.startAge);
    setProjectionYears(preset.projectionYears);
    setIncludeStatePension(preset.includeStatePension);
    setOtherAnnualIncome(preset.includeStatePension ? '0' : preset.otherAnnualIncome);
    setRegion(preset.region);
    setGadRate(preset.gadRate);
    setCappedPct(preset.cappedPct);
  }

  function handleReset() {
    applyPreset(DRAWDOWN_PRESETS[0]);
    setReferenceGiltYield('4.25');
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const params = new URLSearchParams();
    params.set('mode', mode);
    params.set('pot', startingPot);
    params.set('lump', takeLumpSum ? '1' : '0');
    params.set('region', region);
    if (mode === 'flexi-access') {
      params.set('wmode', withdrawalMode);
      params.set('draw', annualWithdrawalGross);
      params.set('growth', annualGrowthPercent);
      params.set('fee', annualFeePercent);
      params.set('inflation', annualInflationPercent);
      params.set('age', startAge);
      params.set('years', projectionYears);
    }

    const shareUrl = `${window.location.origin}/pension-drawdown-calculator/?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  const parsedYearsForHeader = flexiParsed.success ? flexiParsed.data.projectionYears : 25;

  return (
    <div className="space-y-4">
      {/* Quick Presets & Local Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md shadow-[0_4px_18px_-10px_rgba(23,32,51,0.08)] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick scenarios:</span>
          {DRAWDOWN_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#007958] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#006B4E]">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>Calculated locally — zero data stored</span>
          </span>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#005EB8] hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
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
            className="space-y-5 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
          >
            <FormHeaderBar onReset={handleReset} />

            <SegmentedToggle
              label="Drawdown rule mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'flexi-access', label: 'Flexi-Access Projection' },
                { value: 'capped-gad', label: 'Capped Drawdown (GAD)' },
              ]}
            />

            <NumberInputField
              id="drawdown-pot"
              label="Total pension pot"
              prefix="£"
              value={startingPot}
              onChange={setStartingPot}
              min={0}
              max={10_000_000}
              step="100"
              hint="Enter your total defined-contribution pension fund (£0 to £10,000,000)."
              error={
                mode === 'flexi-access'
                  ? flexiErrors.startingPot?.[0]
                  : cappedErrors.totalFund?.[0]
              }
            />

            <CheckboxField
              id="drawdown-lump-sum"
              label="Take 25% tax-free lump sum upfront (capped at £268,275 LSA)"
              checked={takeLumpSum}
              onChange={setTakeLumpSum}
              hint="Leaves 75% (or pot minus £268,275 max PCLS) invested for taxable drawdown."
            />

            {mode === 'flexi-access' ? (
              <>
                <SegmentedToggle
                  label="Withdrawal strategy"
                  value={withdrawalMode}
                  onChange={setWithdrawalMode}
                  options={[
                    { value: 'inflation-adjusted', label: 'Inflation-linked' },
                    { value: 'fixed', label: 'Fixed (£/yr)' },
                    { value: 'percentage', label: '% of Pot (4% rule)' },
                  ]}
                />

                {withdrawalMode === 'percentage' ? (
                  <NumberInputField
                    id="drawdown-percent"
                    label="Annual percentage of remaining pot"
                    suffix="%"
                    value={withdrawalPercentOfPot}
                    onChange={setWithdrawalPercentOfPot}
                    min={0}
                    max={100}
                    step="0.25"
                    hint="4% is the classic initial withdrawal benchmark; percentage mode adapts with pot size."
                    error={flexiErrors.withdrawalPercentOfPot?.[0]}
                  />
                ) : (
                  <NumberInputField
                    id="drawdown-annual-withdrawal"
                    label={
                      withdrawalMode === 'inflation-adjusted'
                        ? 'Year 1 gross annual withdrawal'
                        : 'Fixed gross annual withdrawal'
                    }
                    prefix="£"
                    value={annualWithdrawalGross}
                    onChange={setAnnualWithdrawalGross}
                    min={0}
                    max={10_000_000}
                    step="100"
                    hint={
                      withdrawalMode === 'inflation-adjusted'
                        ? 'Increases each year with your chosen inflation rate to preserve purchasing power.'
                        : 'Remains the same nominal pound sum each year until the pot depletes.'
                    }
                    error={flexiErrors.annualWithdrawalGross?.[0]}
                  />
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <NumberInputField
                    id="drawdown-growth"
                    label="Annual growth"
                    suffix="%"
                    value={annualGrowthPercent}
                    onChange={setAnnualGrowthPercent}
                    min={-100}
                    max={50}
                    step="0.1"
                    error={flexiErrors.annualGrowthPercent?.[0]}
                  />
                  <NumberInputField
                    id="drawdown-fee"
                    label="Annual fee"
                    suffix="%"
                    value={annualFeePercent}
                    onChange={setAnnualFeePercent}
                    min={0}
                    max={10}
                    step="0.05"
                    error={flexiErrors.annualFeePercent?.[0]}
                  />
                  <NumberInputField
                    id="drawdown-inflation"
                    label="Inflation"
                    suffix="%"
                    value={annualInflationPercent}
                    onChange={setAnnualInflationPercent}
                    min={0}
                    max={100}
                    step="0.1"
                    error={flexiErrors.annualInflationPercent?.[0]}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <NumberInputField
                    id="drawdown-start-age"
                    label="Age starting drawdown"
                    suffix="yrs"
                    value={startAge}
                    onChange={setStartAge}
                    min={55}
                    max={95}
                    step="1"
                    hint="Min. age 55 (rising to 57 from April 2028)."
                    error={flexiErrors.startAge?.[0]}
                  />
                  <NumberInputField
                    id="drawdown-years"
                    label="Projection horizon"
                    suffix="yrs"
                    value={projectionYears}
                    onChange={setProjectionYears}
                    min={1}
                    max={50}
                    step="1"
                    hint="Model 1 to 50 years."
                    error={flexiErrors.projectionYears?.[0]}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <NumberInputField
                    id="capped-gad-rate"
                    label="GOV.UK GAD rate per £1,000"
                    prefix="£"
                    value={gadRate}
                    onChange={setGadRate}
                    min={0}
                    max={1000}
                    step="0.5"
                    hint="Look up your age & gilt yield in GOV.UK's 1 Sep 2025 tables."
                    error={cappedErrors.gadRatePerThousandPounds?.[0]}
                  />
                  <NumberInputField
                    id="capped-percentage"
                    label="Capped drawdown % limit"
                    suffix="%"
                    value={cappedPct}
                    onChange={setCappedPct}
                    min={0}
                    max={150}
                    step="5"
                    hint="Statutory ceiling is 150% of Basis Amount."
                    error={cappedErrors.drawdownPercentage?.[0]}
                  />
                </div>

                <NumberInputField
                  id="capped-gilt-yield"
                  label="Reference 15-year UK gilt yield (informational)"
                  suffix="%"
                  value={referenceGiltYield}
                  onChange={setReferenceGiltYield}
                  min={0}
                  max={20}
                  step="0.25"
                  hint="Rounded down to nearest 0.25% when checking official GOV.UK GAD tables."
                />
              </>
            )}

            <CheckboxField
              id="drawdown-state-pension"
              label="Include 2026/27 full New State Pension (£12,547.60/yr)"
              checked={includeStatePension}
              onChange={setIncludeStatePension}
              hint="Adds £241.30/week (£12,547.60/yr) taxable State Pension before calculating Income Tax on drawdown."
            />

            <NumberInputField
              id="drawdown-other-income"
              label="Other annual taxable income"
              prefix="£"
              value={otherAnnualIncome}
              onChange={setOtherAnnualIncome}
              min={0}
              max={10_000_000}
              step="100"
              hint="E.g. part-time pay, DB pension, or rental income (combined with State Pension if ticked)."
              error={
                mode === 'flexi-access'
                  ? flexiErrors.otherAnnualTaxableIncome?.[0]
                  : cappedErrors.otherAnnualTaxableIncome?.[0]
              }
            />

            <SegmentedToggle
              label="UK Income Tax region"
              value={region}
              onChange={setRegion}
              options={[
                { value: 'rUK', label: 'England, Wales & NI' },
                { value: 'scotland', label: 'Scotland' },
              ]}
            />
          </form>
        }
        results={
          <PensionDrawdownResults
            mode={mode}
            flexiResult={flexiResult}
            cappedResult={cappedResult}
            projectionYears={parsedYearsForHeader}
            region={region}
          />
        }
      />
    </div>
  );
}
