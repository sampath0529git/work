'use client';

import { Check, Link2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateBulkVat,
  calculateFlatRateVat,
  calculateVat,
  calculateVatMarginScheme,
  VAT_FLAT_RATE_SECTORS,
  type VatCalculatorMode,
  type VatOperation,
} from '@/lib/calculations/vat';
import { poundsToPence } from '@/lib/formatting/money';
import {
  vatBulkLineSchema,
  vatFlatRateSchema,
  vatMarginSchema,
  vatSchema,
} from '@/lib/validation/calculators';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';
import { VatResults } from './VatResults';

interface VatPreset {
  label: string;
  mode: VatCalculatorMode;
  amount: string;
  operation: VatOperation;
  rateOption: '20' | '5' | '0' | 'custom';
  customRate: string;
  frsTurnover: string;
  frsInclusive: boolean;
  frsSectorId: string;
  frsCustomerRate: string;
  frsDiscount: boolean;
  marginSelling: string;
  marginPurchase: string;
}

const VAT_PRESETS: VatPreset[] = [
  {
    label: '£100 + 20% VAT',
    mode: 'standard',
    amount: '100',
    operation: 'add',
    rateOption: '20',
    customRate: '20',
    frsTurnover: '60000',
    frsInclusive: false,
    frsSectorId: 'it-consultancy',
    frsCustomerRate: '20',
    frsDiscount: false,
    marginSelling: '1000',
    marginPurchase: '600',
  },
  {
    label: '£1,200 Gross − 20%',
    mode: 'standard',
    amount: '1200',
    operation: 'remove',
    rateOption: '20',
    customRate: '20',
    frsTurnover: '60000',
    frsInclusive: false,
    frsSectorId: 'it-consultancy',
    frsCustomerRate: '20',
    frsDiscount: false,
    marginSelling: '1000',
    marginPurchase: '600',
  },
  {
    label: '£500 + 5% Reduced',
    mode: 'standard',
    amount: '500',
    operation: 'add',
    rateOption: '5',
    customRate: '5',
    frsTurnover: '60000',
    frsInclusive: false,
    frsSectorId: 'it-consultancy',
    frsCustomerRate: '20',
    frsDiscount: false,
    marginSelling: '1000',
    marginPurchase: '600',
  },
  {
    label: '£95k Threshold',
    mode: 'standard',
    amount: '95000',
    operation: 'add',
    rateOption: '20',
    customRate: '20',
    frsTurnover: '95000',
    frsInclusive: false,
    frsSectorId: 'it-consultancy',
    frsCustomerRate: '20',
    frsDiscount: false,
    marginSelling: '1000',
    marginPurchase: '600',
  },
  {
    label: 'FRS 14.5% IT',
    mode: 'flat-rate',
    amount: '60000',
    operation: 'add',
    rateOption: '20',
    customRate: '20',
    frsTurnover: '60000',
    frsInclusive: false,
    frsSectorId: 'it-consultancy',
    frsCustomerRate: '20',
    frsDiscount: false,
    marginSelling: '1000',
    marginPurchase: '600',
  },
  {
    label: 'Margin Scheme',
    mode: 'margin',
    amount: '1000',
    operation: 'add',
    rateOption: '20',
    customRate: '20',
    frsTurnover: '60000',
    frsInclusive: false,
    frsSectorId: 'it-consultancy',
    frsCustomerRate: '20',
    frsDiscount: false,
    marginSelling: '1000',
    marginPurchase: '600',
  },
];

interface BulkRowState {
  id: string;
  label: string;
  amount: string;
  operation: VatOperation;
  vatRatePercent: string;
}

const DEFAULT_BULK_ROWS: BulkRowState[] = [
  { id: 'row-1', label: 'Consulting fee', amount: '1500', operation: 'add', vatRatePercent: '20' },
  { id: 'row-2', label: 'Home energy / supply', amount: '210', operation: 'remove', vatRatePercent: '5' },
  { id: 'row-3', label: 'Printed manual (zero-rated)', amount: '80', operation: 'add', vatRatePercent: '0' },
];

const VALID_MODES: VatCalculatorMode[] = ['standard', 'flat-rate', 'margin', 'bulk'];

function sanitizeAmountParam(val: string | null, fallback: string, max = 999_999_999.99): string {
  if (!val) return fallback;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > max) return fallback;
  return String(n);
}

export function VatCalculator() {
  const searchParams = useSearchParams();
  const qpMode = searchParams.get('mode') as VatCalculatorMode | null;
  const qpOp = searchParams.get('op') as VatOperation | null;
  const qpRate = searchParams.get('rate');

  const initialRateOption: '20' | '5' | '0' | 'custom' =
    qpRate === '5' || qpRate === '0' || qpRate === '20'
      ? qpRate
      : qpRate !== null && Number.isFinite(Number(qpRate))
        ? 'custom'
        : '20';

  const [mode, setMode] = useState<VatCalculatorMode>(
    qpMode && VALID_MODES.includes(qpMode) ? qpMode : 'standard',
  );
  const [amount, setAmount] = useState(() =>
    sanitizeAmountParam(searchParams.get('amount'), '1000'),
  );
  const [operation, setOperation] = useState<VatOperation>(
    qpOp === 'remove' || qpOp === 'add' ? qpOp : 'add',
  );
  const [rateOption, setRateOption] = useState<'20' | '5' | '0' | 'custom'>(initialRateOption);
  const [customRate, setCustomRate] = useState(() =>
    qpRate && Number.isFinite(Number(qpRate)) ? sanitizeAmountParam(qpRate, '20', 100) : '20',
  );

  // Flat Rate Scheme state
  const [frsTurnover, setFrsTurnover] = useState('60000');
  const [frsInclusive, setFrsInclusive] = useState(false);
  const [frsSectorId, setFrsSectorId] = useState('it-consultancy');
  const [frsCustomPercent, setFrsCustomPercent] = useState('14.5');
  const [frsCustomerRate, setFrsCustomerRate] = useState('20');
  const [frsDiscount, setFrsDiscount] = useState(false);

  // Margin Scheme state
  const [marginSelling, setMarginSelling] = useState('1000');
  const [marginPurchase, setMarginPurchase] = useState('600');
  const [marginRate, setMarginRate] = useState('20');

  // Bulk mode state
  const [bulkRows, setBulkRows] = useState<BulkRowState[]>(DEFAULT_BULK_ROWS);

  const [copiedLink, setCopiedLink] = useState(false);

  const effectiveStandardRate = rateOption === 'custom' ? customRate : rateOption;

  // Standard validation & computation
  const standardParsed = useMemo(
    () =>
      vatSchema.safeParse({
        amount,
        operation,
        vatRatePercent: effectiveStandardRate,
      }),
    [amount, operation, effectiveStandardRate],
  );

  const standardResult = useMemo(() => {
    if (!standardParsed.success) return null;
    return calculateVat({
      amountPence: poundsToPence(standardParsed.data.amount),
      operation: standardParsed.data.operation,
      vatRatePercent: standardParsed.data.vatRatePercent,
    });
  }, [standardParsed]);

  // Flat Rate Scheme validation & computation
  const selectedSector = useMemo(
    () => VAT_FLAT_RATE_SECTORS.find((s) => s.id === frsSectorId),
    [frsSectorId],
  );
  const activeFrsPercent =
    frsSectorId === 'custom' ? frsCustomPercent : String(selectedSector?.ratePercent ?? 14.5);

  const flatRateParsed = useMemo(
    () =>
      vatFlatRateSchema.safeParse({
        turnover: frsTurnover,
        turnoverIsInclusive: frsInclusive,
        customerVatRatePercent: frsCustomerRate,
        flatRatePercent: activeFrsPercent,
        applyFirstYearDiscount: frsDiscount,
      }),
    [frsTurnover, frsInclusive, frsCustomerRate, activeFrsPercent, frsDiscount],
  );

  const flatRateResult = useMemo(() => {
    if (!flatRateParsed.success) return null;
    const d = flatRateParsed.data;
    return calculateFlatRateVat({
      turnoverPence: poundsToPence(d.turnover),
      turnoverIsInclusive: d.turnoverIsInclusive,
      customerVatRatePercent: d.customerVatRatePercent,
      flatRatePercent: d.flatRatePercent,
      applyFirstYearDiscount: d.applyFirstYearDiscount,
    });
  }, [flatRateParsed]);

  // Margin Scheme validation & computation
  const marginParsed = useMemo(
    () =>
      vatMarginSchema.safeParse({
        sellingPrice: marginSelling,
        purchasePrice: marginPurchase,
        vatRatePercent: marginRate,
      }),
    [marginSelling, marginPurchase, marginRate],
  );

  const marginResult = useMemo(() => {
    if (!marginParsed.success) return null;
    const d = marginParsed.data;
    return calculateVatMarginScheme({
      sellingPricePence: poundsToPence(d.sellingPrice),
      purchasePricePence: poundsToPence(d.purchasePrice),
      vatRatePercent: d.vatRatePercent,
    });
  }, [marginParsed]);

  // Bulk mode validation & computation
  const bulkParsedRows = useMemo(
    () =>
      bulkRows.map((row) => ({
        id: row.id,
        parsed: vatBulkLineSchema.safeParse({
          label: row.label,
          amount: row.amount,
          operation: row.operation,
          vatRatePercent: row.vatRatePercent,
        }),
      })),
    [bulkRows],
  );

  const bulkAllValid =
    bulkParsedRows.length > 0 && bulkParsedRows.every((entry) => entry.parsed.success);

  const bulkResult = useMemo(() => {
    if (!bulkAllValid) return null;
    return calculateBulkVat(
      bulkParsedRows.map((entry) => {
        if (!entry.parsed.success) {
          return { label: '', amountPence: 0, operation: 'add' as const, vatRatePercent: 20 };
        }
        return {
          label: entry.parsed.data.label,
          amountPence: poundsToPence(entry.parsed.data.amount),
          operation: entry.parsed.data.operation,
          vatRatePercent: entry.parsed.data.vatRatePercent,
        };
      }),
    );
  }, [bulkAllValid, bulkParsedRows]);

  const standardErrors = standardParsed.success ? {} : standardParsed.error.flatten().fieldErrors;
  const flatRateErrors = flatRateParsed.success ? {} : flatRateParsed.error.flatten().fieldErrors;
  const marginErrors = marginParsed.success ? {} : marginParsed.error.flatten().fieldErrors;

  function applyPreset(preset: VatPreset) {
    setMode(preset.mode);
    setAmount(preset.amount);
    setOperation(preset.operation);
    setRateOption(preset.rateOption);
    setCustomRate(preset.customRate);
    setFrsTurnover(preset.frsTurnover);
    setFrsInclusive(preset.frsInclusive);
    setFrsSectorId(preset.frsSectorId);
    setFrsCustomerRate(preset.frsCustomerRate);
    setFrsDiscount(preset.frsDiscount);
    setMarginSelling(preset.marginSelling);
    setMarginPurchase(preset.marginPurchase);
  }

  function handleReset() {
    setMode('standard');
    setAmount('1000');
    setOperation('add');
    setRateOption('20');
    setCustomRate('20');
    setFrsTurnover('60000');
    setFrsInclusive(false);
    setFrsSectorId('it-consultancy');
    setFrsCustomPercent('14.5');
    setFrsCustomerRate('20');
    setFrsDiscount(false);
    setMarginSelling('1000');
    setMarginPurchase('600');
    setMarginRate('20');
    setBulkRows(DEFAULT_BULK_ROWS);
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const params = new URLSearchParams();
    params.set('mode', mode);
    if (mode === 'standard') {
      params.set('amount', amount);
      params.set('op', operation);
      params.set('rate', effectiveStandardRate);
    }

    const shareUrl = `${window.location.origin}/vat-calculator/?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  function addBulkRow() {
    setBulkRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${prev.length + 1}`,
        label: `Item ${prev.length + 1}`,
        amount: '100',
        operation: 'add',
        vatRatePercent: '20',
      },
    ]);
  }

  function removeBulkRow(id: string) {
    setBulkRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  }

  function updateBulkRow(id: string, patch: Partial<BulkRowState>) {
    setBulkRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  return (
    <div className="space-y-4">
      {/* Quick Presets & Local Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md shadow-[0_4px_18px_-10px_rgba(23,32,51,0.08)] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick scenarios:</span>
          {VAT_PRESETS.map((preset) => (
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

            {/* Mode Switcher */}
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#172033]">Calculation mode</span>
              <div
                role="group"
                aria-label="VAT calculation mode"
                className="grid grid-cols-1 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-1 min-[360px]:grid-cols-2"
              >
                {[
                  { value: 'standard' as const, label: 'Add / Remove VAT' },
                  { value: 'flat-rate' as const, label: 'Flat Rate Scheme' },
                  { value: 'margin' as const, label: 'Margin Scheme' },
                  { value: 'bulk' as const, label: 'Bulk / Multi-Item' },
                ].map((opt) => {
                  const active = opt.value === mode;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMode(opt.value)}
                      aria-pressed={active}
                      className={`min-h-[44px] rounded-md px-2.5 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                        active
                          ? 'bg-[#007958] text-white'
                          : 'text-[#475569] hover:text-[#172033]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Standard VAT Inputs */}
            {mode === 'standard' && (
              <>
                <SegmentedToggle
                  label="VAT direction"
                  value={operation}
                  onChange={setOperation}
                  options={[
                    { value: 'add', label: 'Add VAT (Net → Gross)' },
                    { value: 'remove', label: 'Remove VAT (Gross → Net)' },
                  ]}
                />

                <NumberInputField
                  id="vat-amount"
                  label={
                    operation === 'add'
                      ? 'Net amount (excluding VAT)'
                      : 'Gross amount (including VAT)'
                  }
                  prefix="£"
                  value={amount}
                  onChange={setAmount}
                  min={0}
                  max={999_999_999.99}
                  step="0.01"
                  hint="Enter any UK value from £0.00 up to £999,999,999.99."
                  error={standardErrors.amount?.[0]}
                />

                <div className="space-y-2">
                  <span className="block text-sm font-medium text-[#172033]">UK VAT rate</span>
                  <div
                    role="group"
                    aria-label="UK VAT rate"
                    className="grid grid-cols-2 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-1 sm:grid-cols-4"
                  >
                    {[
                      { value: '20' as const, label: '20% Std' },
                      { value: '5' as const, label: '5% Red' },
                      { value: '0' as const, label: '0% Zero' },
                      { value: 'custom' as const, label: 'Custom %' },
                    ].map((opt) => {
                      const active = opt.value === rateOption;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRateOption(opt.value)}
                          aria-pressed={active}
                          className={`min-h-[44px] rounded-md px-2 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                            active
                              ? 'bg-[#007958] text-white'
                              : 'text-[#475569] hover:text-[#172033]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {rateOption === 'custom' && (
                  <NumberInputField
                    id="vat-custom-rate"
                    label="Custom VAT rate"
                    suffix="%"
                    value={customRate}
                    onChange={setCustomRate}
                    min={0}
                    max={100}
                    step="0.1"
                    hint="Enter a custom percentage between 0% and 100%."
                    error={standardErrors.vatRatePercent?.[0]}
                  />
                )}
              </>
            )}

            {/* Flat Rate Scheme Inputs */}
            {mode === 'flat-rate' && (
              <>
                <NumberInputField
                  id="frs-turnover"
                  label={
                    frsInclusive
                      ? 'Annual turnover (VAT-inclusive)'
                      : 'Annual taxable turnover (ex. VAT)'
                  }
                  prefix="£"
                  value={frsTurnover}
                  onChange={setFrsTurnover}
                  min={0}
                  max={999_999_999.99}
                  step="0.01"
                  hint="Joining limit: £150,000 ex. VAT. Must leave above £230,000 inc. VAT."
                  error={flatRateErrors.turnover?.[0]}
                />

                <CheckboxField
                  id="frs-inclusive"
                  label="Turnover figure already includes customer VAT"
                  checked={frsInclusive}
                  onChange={setFrsInclusive}
                  hint="Tick if entering gross VAT-inclusive sales instead of net sales."
                />

                <SelectField
                  id="frs-sector"
                  label="HMRC Flat Rate Scheme sector"
                  value={frsSectorId}
                  onChange={setFrsSectorId}
                  options={[
                    ...VAT_FLAT_RATE_SECTORS.map((s) => ({
                      value: s.id,
                      label: s.label,
                    })),
                    { value: 'custom', label: 'Custom Flat Rate percentage' },
                  ]}
                  hint={selectedSector?.notes}
                />

                {frsSectorId === 'custom' && (
                  <NumberInputField
                    id="frs-custom-percent"
                    label="Custom Flat Rate percentage"
                    suffix="%"
                    value={frsCustomPercent}
                    onChange={setFrsCustomPercent}
                    min={0}
                    max={100}
                    step="0.5"
                    error={flatRateErrors.flatRatePercent?.[0]}
                  />
                )}

                <SelectField
                  id="frs-customer-rate"
                  label="VAT rate charged on customer invoices"
                  value={frsCustomerRate}
                  onChange={setFrsCustomerRate}
                  options={[
                    { value: '20', label: '20% Standard UK rate' },
                    { value: '5', label: '5% Reduced UK rate' },
                    { value: '0', label: '0% Zero-rated supplies' },
                  ]}
                />

                <CheckboxField
                  id="frs-first-year"
                  label="Apply 1% first-year VAT registration discount"
                  checked={frsDiscount}
                  onChange={setFrsDiscount}
                  hint="HMRC grants a 1% flat-rate reduction during your first 12 months of VAT registration."
                />
              </>
            )}

            {/* Margin Scheme Inputs */}
            {mode === 'margin' && (
              <>
                <NumberInputField
                  id="margin-selling"
                  label="Selling price"
                  prefix="£"
                  value={marginSelling}
                  onChange={setMarginSelling}
                  min={0}
                  max={999_999_999.99}
                  step="0.01"
                  hint="Total price charged to the buyer (second-hand goods, art, antiques)."
                  error={marginErrors.sellingPrice?.[0]}
                />

                <NumberInputField
                  id="margin-purchase"
                  label="Purchase price"
                  prefix="£"
                  value={marginPurchase}
                  onChange={setMarginPurchase}
                  min={0}
                  max={999_999_999.99}
                  step="0.01"
                  hint="Original purchase cost of the eligible item (excluding repair expenses)."
                  error={marginErrors.purchasePrice?.[0]}
                />

                <NumberInputField
                  id="margin-rate"
                  label="Margin VAT rate"
                  suffix="%"
                  value={marginRate}
                  onChange={setMarginRate}
                  min={0}
                  max={100}
                  step="0.5"
                  hint="Standard 20% margin VAT uses the 1/6 VAT fraction of positive gross margin."
                  error={marginErrors.vatRatePercent?.[0]}
                />
              </>
            )}

            {/* Bulk / Multi-Item Inputs */}
            {mode === 'bulk' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#172033]">
                    Invoice / expense lines ({bulkRows.length})
                  </span>
                  <button
                    type="button"
                    onClick={addBulkRow}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#007958] bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#006B4E] hover:bg-[#D1FAE5]"
                  >
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Add row</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {bulkRows.map((row, idx) => {
                    const rowEntry = bulkParsedRows[idx];
                    const rowErrors =
                      rowEntry && !rowEntry.parsed.success
                        ? rowEntry.parsed.error.flatten().fieldErrors
                        : {};
                    return (
                      <div
                        key={row.id}
                        className="space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`${row.id}-label`}
                            className="sr-only"
                          >
                            Item {idx + 1} description
                          </label>
                          <input
                            id={`${row.id}-label`}
                            type="text"
                            value={row.label}
                            onChange={(e) => updateBulkRow(row.id, { label: e.target.value })}
                            placeholder={`Item ${idx + 1}`}
                            className="min-h-[44px] min-w-0 flex-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#172033] focus:border-[#007958] focus:outline-none"
                          />
                          {bulkRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeBulkRow(row.id)}
                              aria-label={`Remove ${row.label || `Item ${idx + 1}`}`}
                              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626]"
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
                          <div>
                            <label
                              htmlFor={`${row.id}-amount`}
                              className="block text-[11px] font-medium text-[#475569]"
                            >
                              Amount (£)
                            </label>
                            <input
                              id={`${row.id}-amount`}
                              type="number"
                              inputMode="decimal"
                              min={0}
                              max={999_999_999.99}
                              step="0.01"
                              value={row.amount}
                              onChange={(e) => updateBulkRow(row.id, { amount: e.target.value })}
                              className="mt-1 min-h-[44px] w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 font-mono text-xs text-[#172033]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`${row.id}-op`}
                              className="block text-[11px] font-medium text-[#475569]"
                            >
                              Mode
                            </label>
                            <select
                              id={`${row.id}-op`}
                              value={row.operation}
                              onChange={(e) =>
                                updateBulkRow(row.id, {
                                  operation: e.target.value as VatOperation,
                                })
                              }
                              className="mt-1 min-h-[44px] w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-xs text-[#172033]"
                            >
                              <option value="add">Add VAT</option>
                              <option value="remove">Remove VAT</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor={`${row.id}-rate`}
                              className="block text-[11px] font-medium text-[#475569]"
                            >
                              Rate (%)
                            </label>
                            <input
                              id={`${row.id}-rate`}
                              type="number"
                              inputMode="decimal"
                              min={0}
                              max={100}
                              step="0.5"
                              value={row.vatRatePercent}
                              onChange={(e) =>
                                updateBulkRow(row.id, { vatRatePercent: e.target.value })
                              }
                              className="mt-1 min-h-[44px] w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 font-mono text-xs text-[#172033]"
                            />
                          </div>
                        </div>

                        {(rowErrors.amount?.[0] || rowErrors.vatRatePercent?.[0]) && (
                          <p role="alert" className="text-xs font-medium text-[#DC2626]">
                            {rowErrors.amount?.[0] ?? rowErrors.vatRatePercent?.[0]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        }
        results={
          <VatResults
            mode={mode}
            standardResult={standardResult}
            flatRateResult={flatRateResult}
            marginResult={marginResult}
            bulkResult={bulkResult}
            selectedSectorLabel={selectedSector?.label}
          />
        }
      />
    </div>
  );
}
