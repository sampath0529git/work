'use client';

import { Check, Link2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateEmployerNiPayroll,
  NI_CATEGORY_METADATA,
  type EmployerNiCategory,
  type EmployerNiEmploymentType,
  type EmployerNiPayrollMode,
  type NiPayPeriod,
} from '@/lib/calculations/nationalInsurance';
import { poundsToPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { employerNiSchema } from '@/lib/validation/calculators';
import { EmployerNiResults } from './EmployerNiResults';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

interface StaffRowState {
  id: string;
  label: string;
  grossPay: string;
  employeeCount: string;
  category: EmployerNiCategory;
  employmentType: EmployerNiEmploymentType;
  isDirector: boolean;
  salarySacrifice: string;
}

const VALID_CATEGORIES: EmployerNiCategory[] = ['A', 'B', 'C', 'H', 'J', 'M', 'V', 'Z'];
const VALID_PERIODS: NiPayPeriod[] = ['annual', 'monthly', 'fortnightly', 'weekly'];
const VALID_TYPES: EmployerNiEmploymentType[] = ['standard', 'director', 'part-time'];

const CATEGORY_OPTIONS: Array<{ value: EmployerNiCategory; label: string }> = [
  { value: 'A', label: 'Category A — Standard employee (15% over £5,000)' },
  { value: 'M', label: 'Category M — Under 21 (0% up to £50,270 UST)' },
  { value: 'H', label: 'Category H — Apprentice under 25 (0% up to £50,270 UST)' },
  { value: 'V', label: 'Category V — Veteran Year 1 (0% up to £50,270 UST)' },
  { value: 'C', label: 'Category C — Over State Pension age (15% ER / 0% EE)' },
  { value: 'J', label: 'Category J — Deferred NI certificate (15% ER / 2% EE)' },
  { value: 'B', label: 'Category B — Reduced-rate election (15% ER / 1.85% EE)' },
  { value: 'Z', label: 'Category Z — Under 21 deferred (0% ER to £50,270 UST)' },
];

interface EmployerNiPreset {
  label: string;
  mode: EmployerNiPayrollMode;
  period: NiPayPeriod;
  applyEmploymentAllowance: boolean;
  isSoleDirectorCompany: boolean;
  includeApprenticeshipLevy: boolean;
  rows: StaffRowState[];
}

const PRESETS: EmployerNiPreset[] = [
  {
    label: '1 × £35k (No EA)',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: false,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Standard employee',
        grossPay: '35000',
        employeeCount: '1',
        category: 'A',
        employmentType: 'standard',
        isDirector: false,
        salarySacrifice: '0',
      },
    ],
  },
  {
    label: '5 × £30k (+ £10.5k EA)',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: true,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Full-time staff',
        grossPay: '30000',
        employeeCount: '5',
        category: 'A',
        employmentType: 'standard',
        isDirector: false,
        salarySacrifice: '0',
      },
    ],
  },
  {
    label: 'Sole Director (£12,570)',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: true,
    isSoleDirectorCompany: true,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Company director',
        grossPay: '12570',
        employeeCount: '1',
        category: 'A',
        employmentType: 'director',
        isDirector: true,
        salarySacrifice: '0',
      },
    ],
  },
  {
    label: 'Apprentice Cat H (£28k)',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: false,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Apprentice under 25',
        grossPay: '28000',
        employeeCount: '1',
        category: 'H',
        employmentType: 'standard',
        isDirector: false,
        salarySacrifice: '0',
      },
    ],
  },
  {
    label: 'Multi-Team + Levy (£3.5m)',
    mode: 'workforce',
    period: 'annual',
    applyEmploymentAllowance: true,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: true,
    rows: [
      {
        id: 'row-1',
        label: 'Managing Directors',
        grossPay: '90000',
        employeeCount: '2',
        category: 'A',
        employmentType: 'director',
        isDirector: true,
        salarySacrifice: '0',
      },
      {
        id: 'row-2',
        label: 'Core Staff Team',
        grossPay: '45000',
        employeeCount: '70',
        category: 'A',
        employmentType: 'standard',
        isDirector: false,
        salarySacrifice: '0',
      },
      {
        id: 'row-3',
        label: 'Apprentices (<25)',
        grossPay: '24000',
        employeeCount: '8',
        category: 'H',
        employmentType: 'standard',
        isDirector: false,
        salarySacrifice: '0',
      },
    ],
  },
];

function sanitizeParamNumber(val: string | null, fallback: string, min = 0, max = 10_000_000): string {
  if (!val) return fallback;
  const n = Number(val);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return String(n);
}

export function EmployerNiCalculator() {
  const searchParams = useSearchParams();
  const config = getTaxYearConfig('2026-27');

  const qpMode = searchParams.get('mode') as EmployerNiPayrollMode | null;
  const qpPeriod = searchParams.get('period') as NiPayPeriod | null;
  const qpCat = searchParams.get('cat') as EmployerNiCategory | null;
  const qpType = searchParams.get('type') as EmployerNiEmploymentType | null;

  const [mode, setMode] = useState<EmployerNiPayrollMode>(
    qpMode === 'workforce' ? 'workforce' : 'single',
  );
  const [period, setPeriod] = useState<NiPayPeriod>(
    qpPeriod && VALID_PERIODS.includes(qpPeriod) ? qpPeriod : 'annual',
  );

  const initialCat: EmployerNiCategory =
    qpCat && VALID_CATEGORIES.includes(qpCat) ? qpCat : 'A';
  const initialType: EmployerNiEmploymentType =
    qpType && VALID_TYPES.includes(qpType) ? qpType : 'standard';

  const [rows, setRows] = useState<StaffRowState[]>(() => [
    {
      id: 'row-1',
      label: 'Staff Group 1',
      grossPay: sanitizeParamNumber(searchParams.get('pay'), '35000', 0, 10_000_000),
      employeeCount: sanitizeParamNumber(searchParams.get('count'), '1', 1, 500),
      category: initialCat,
      employmentType: initialType,
      isDirector: initialType === 'director',
      salarySacrifice: sanitizeParamNumber(searchParams.get('sac'), '0', 0, 10_000_000),
    },
  ]);

  const [applyEmploymentAllowance, setApplyEmploymentAllowance] = useState(
    () => searchParams.get('ea') === '1',
  );
  const [isSoleDirectorCompany, setIsSoleDirectorCompany] = useState(
    () => searchParams.get('sole') === '1',
  );
  const [includeApprenticeshipLevy, setIncludeApprenticeshipLevy] = useState(
    () => searchParams.get('levy') === '1',
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const activeRows = useMemo(
    () => (mode === 'single' ? [rows[0]] : rows),
    [mode, rows],
  );

  const parsed = useMemo(() => {
    return employerNiSchema.safeParse({
      mode,
      period,
      staffGroups: activeRows.map((row) => ({
        id: row.id,
        label: row.label,
        grossPay: row.grossPay,
        employeeCount: row.employeeCount,
        category: row.category,
        employmentType: row.employmentType,
        isDirector: row.isDirector || row.employmentType === 'director',
        salarySacrifice: row.salarySacrifice,
      })),
      applyEmploymentAllowance,
      isSoleDirectorCompany,
      includeApprenticeshipLevy,
    });
  }, [
    mode,
    period,
    activeRows,
    applyEmploymentAllowance,
    isSoleDirectorCompany,
    includeApprenticeshipLevy,
  ]);

  const fieldErrors = useMemo(() => {
    const map: Record<string, string> = {};
    if (parsed.success) return map;
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.');
      if (!map[key]) map[key] = issue.message;
    }
    return map;
  }, [parsed]);

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const data = parsed.data;
    return calculateEmployerNiPayroll({
      mode: data.mode,
      period: data.period,
      staffGroups: data.staffGroups.map((grp) => ({
        id: grp.id,
        label: grp.label,
        grossPayPeriodPence: poundsToPence(grp.grossPay),
        employeeCount: grp.employeeCount,
        category: grp.category,
        employmentType: grp.employmentType,
        isDirector: grp.isDirector,
        salarySacrificePeriodPence: poundsToPence(grp.salarySacrifice),
      })),
      applyEmploymentAllowance: data.applyEmploymentAllowance,
      isSoleDirectorCompany: data.isSoleDirectorCompany,
      includeApprenticeshipLevy: data.includeApprenticeshipLevy,
      config,
    });
  }, [parsed, config]);

  function updateRow(index: number, patch: Partial<StaffRowState>) {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    );
  }

  function handleAddRow() {
    if (rows.length >= 10) return;
    setRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        label: `Staff Group ${prev.length + 1}`,
        grossPay: '30000',
        employeeCount: '1',
        category: 'A',
        employmentType: 'standard',
        isDirector: false,
        salarySacrifice: '0',
      },
    ]);
  }

  function handleRemoveRow(index: number) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  }

  function applyPreset(preset: EmployerNiPreset) {
    setMode(preset.mode);
    setPeriod(preset.period);
    setRows(preset.rows.map((r) => ({ ...r })));
    setApplyEmploymentAllowance(preset.applyEmploymentAllowance);
    setIsSoleDirectorCompany(preset.isSoleDirectorCompany);
    setIncludeApprenticeshipLevy(preset.includeApprenticeshipLevy);
  }

  function handleReset() {
    applyPreset(PRESETS[0]);
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const primary = rows[0];
    const params = new URLSearchParams({
      mode,
      period,
      pay: primary.grossPay,
      count: primary.employeeCount,
      cat: primary.category,
      type: primary.employmentType,
      sac: primary.salarySacrifice,
      ea: applyEmploymentAllowance ? '1' : '0',
      sole: isSoleDirectorCompany ? '1' : '0',
      levy: includeApprenticeshipLevy ? '1' : '0',
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  const periodNoun =
    period === 'annual'
      ? 'annual'
      : period === 'monthly'
        ? 'monthly'
        : period === 'fortnightly'
          ? '2-weekly'
          : 'weekly';

  return (
    <TwoColumnCalculatorGrid
      form={
        <form
          onSubmit={(e) => e.preventDefault()}
          noValidate
          className="space-y-5 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
        >
          <FormHeaderBar onReset={handleReset} />

          {/* Quick Scenario Presets */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Quick UK Employer Scenarios
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-2 text-xs font-medium text-[#172033] transition-colors hover:border-[#006B4E] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <SegmentedToggle<EmployerNiPayrollMode>
            label="Calculation scope"
            value={mode}
            onChange={(nextMode) => {
              setMode(nextMode);
              if (nextMode === 'workforce' && rows.length === 1) {
                setRows((prev) => [
                  { ...prev[0], label: 'Staff Group 1' },
                  {
                    id: 'row-2',
                    label: 'Apprentices / Under 21',
                    grossPay: '24000',
                    employeeCount: '2',
                    category: 'M',
                    employmentType: 'standard',
                    isDirector: false,
                    salarySacrifice: '0',
                  },
                ]);
              }
            }}
            options={[
              { value: 'single', label: 'Single / Identical Staff' },
              { value: 'workforce', label: 'Multi-Staff Payroll' },
            ]}
          />

          <SegmentedToggle<NiPayPeriod>
            label="Pay frequency"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'annual', label: 'Annual' },
              { value: 'monthly', label: 'Monthly' },
              { value: 'fortnightly', label: '2-Weekly' },
              { value: 'weekly', label: 'Weekly' },
            ]}
          />

          {mode === 'single' ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberInputField
                  id="erni-pay"
                  label={`Employee gross ${periodNoun} pay`}
                  prefix="£"
                  value={rows[0].grossPay}
                  onChange={(v) => updateRow(0, { grossPay: v })}
                  placeholder="35000"
                  error={fieldErrors['staffGroups.0.grossPay']}
                />
                <NumberInputField
                  id="erni-count"
                  label="Number of employees"
                  value={rows[0].employeeCount}
                  onChange={(v) => updateRow(0, { employeeCount: v })}
                  step="1"
                  min={1}
                  max={500}
                  hint="Enter 1 for an individual or scale up to 500 identical roles"
                  error={fieldErrors['staffGroups.0.employeeCount']}
                />
              </div>

              <SelectField
                id="erni-type"
                label="Employment type"
                value={rows[0].employmentType}
                onChange={(v) => {
                  const nextType = v as EmployerNiEmploymentType;
                  updateRow(0, {
                    employmentType: nextType,
                    isDirector: nextType === 'director',
                  });
                  if (nextType === 'director' && Number(rows[0].employeeCount) === 1) {
                    setIsSoleDirectorCompany(true);
                  }
                }}
                options={[
                  { value: 'standard', label: 'Standard employee (per-period threshold)' },
                  {
                    value: 'director',
                    label: 'Company director (annual earnings basis)',
                  },
                  { value: 'part-time', label: 'Part-time employee (per-period threshold)' },
                ]}
                hint="Directors use HMRC's £5,000 annual Secondary Threshold rather than monthly/weekly pro-rata thresholds."
              />

              <SelectField
                id="erni-category"
                label="National Insurance category letter"
                value={rows[0].category}
                onChange={(v) => updateRow(0, { category: v as EmployerNiCategory })}
                options={CATEGORY_OPTIONS}
                hint={NI_CATEGORY_METADATA[rows[0].category].description}
              />

              <NumberInputField
                id="erni-sacrifice"
                label={`Salary sacrifice per employee (${periodNoun})`}
                prefix="£"
                value={rows[0].salarySacrifice}
                onChange={(v) => updateRow(0, { salarySacrifice: v })}
                placeholder="0"
                hint="Contractual pension or EV sacrifice saves 15% Employer NI."
                error={fieldErrors['staffGroups.0.salarySacrifice']}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Workforce Groups ({rows.length}/10)
                </p>
                {rows.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#006B4E] bg-white px-3 py-1.5 text-xs font-semibold text-[#006B4E] hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Group
                  </button>
                )}
              </div>

              {rows.map((row, idx) => (
                <div
                  key={row.id}
                  className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`erni-row-label-${idx}`}
                        className="sr-only"
                      >
                        Group {idx + 1} label
                      </label>
                      <input
                        id={`erni-row-label-${idx}`}
                        type="text"
                        value={row.label}
                        onChange={(e) => updateRow(idx, { label: e.target.value })}
                        placeholder={`Staff Group ${idx + 1}`}
                        className="min-h-[44px] w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172033] focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        aria-label={`Remove ${row.label}`}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#475569] hover:border-red-300 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumberInputField
                      id={`erni-row-pay-${idx}`}
                      label={`${periodNoun} pay per person`}
                      prefix="£"
                      value={row.grossPay}
                      onChange={(v) => updateRow(idx, { grossPay: v })}
                      error={fieldErrors[`staffGroups.${idx}.grossPay`]}
                    />
                    <NumberInputField
                      id={`erni-row-count-${idx}`}
                      label="Headcount"
                      value={row.employeeCount}
                      onChange={(v) => updateRow(idx, { employeeCount: v })}
                      step="1"
                      min={1}
                      max={500}
                      error={fieldErrors[`staffGroups.${idx}.employeeCount`]}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField
                      id={`erni-row-cat-${idx}`}
                      label="NI category"
                      value={row.category}
                      onChange={(v) =>
                        updateRow(idx, { category: v as EmployerNiCategory })
                      }
                      options={CATEGORY_OPTIONS}
                    />
                    <NumberInputField
                      id={`erni-row-sac-${idx}`}
                      label="Salary sacrifice"
                      prefix="£"
                      value={row.salarySacrifice}
                      onChange={(v) => updateRow(idx, { salarySacrifice: v })}
                      error={fieldErrors[`staffGroups.${idx}.salarySacrifice`]}
                    />
                  </div>

                  <CheckboxField
                    id={`erni-row-dir-${idx}`}
                    label="Company director (annual NI assessment)"
                    checked={row.isDirector}
                    onChange={(checked) =>
                      updateRow(idx, {
                        isDirector: checked,
                        employmentType: checked ? 'director' : 'standard',
                      })
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {/* Statutory Allowances & Levies */}
          <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <CheckboxField
              id="erni-ea"
              label="Apply 2026/27 Employment Allowance (up to £10,500/year)"
              hint="Eligible businesses deduct up to £10,500 across total annual payroll (prior £100k NI cap was removed from April 2025)."
              checked={applyEmploymentAllowance}
              onChange={setApplyEmploymentAllowance}
            />

            <CheckboxField
              id="erni-sole-director"
              label="Single-director company (no other staff paid over £5,000)"
              hint="Sole-director limited companies cannot claim Employment Allowance under HMRC rules."
              checked={isSoleDirectorCompany}
              onChange={setIsSoleDirectorCompany}
            />

            <CheckboxField
              id="erni-levy"
              label="Include Apprenticeship Levy (0.5% on annual pay bill over £3,000,000)"
              hint="Applies £15,000 annual allowance, meaning 0.5% levy is payable only on NI-able payroll above £3m."
              checked={includeApprenticeshipLevy}
              onChange={setIncludeApprenticeshipLevy}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#006B4E]" aria-hidden="true" />
              <span>100% private — calculated locally</span>
            </span>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-[#006B4E]" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedLink ? 'Shareable link copied' : 'Copy shareable link'}
            </button>
          </div>
        </form>
      }
      results={<EmployerNiResults result={result} />}
    />
  );
}
