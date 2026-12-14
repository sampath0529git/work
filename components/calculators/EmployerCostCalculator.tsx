'use client';

import { Check, Link2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateEmploymentCostPayroll,
  type EmploymentCostMode,
  type EmploymentCostWorkerType,
} from '@/lib/calculations/employmentCost';
import {
  NI_CATEGORY_METADATA,
  type EmployerNiCategory,
  type NiPayPeriod,
} from '@/lib/calculations/nationalInsurance';
import type { PensionBaseBasis } from '@/lib/calculations/payrollEngine';
import { poundsToPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { employmentCostSchema } from '@/lib/validation/calculators';
import { EmployerCostResults } from './EmployerCostResults';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

interface CostRowState {
  id: string;
  label: string;
  grossPay: string;
  annualBonus: string;
  employeeCount: string;
  employmentType: EmploymentCostWorkerType;
  isDirector: boolean;
  category: EmployerNiCategory;
  pensionBasis: PensionBaseBasis;
  employerPensionPercent: string;
  employeePensionPercent: string;
  usePensionSalarySacrifice: boolean;
  taxableBenefitsAnnual: string;
  nonTaxableOverheadsAnnual: string;
}

const VALID_CATEGORIES: EmployerNiCategory[] = ['A', 'B', 'C', 'H', 'J', 'M', 'V', 'Z'];
const VALID_PERIODS: NiPayPeriod[] = ['annual', 'monthly', 'fortnightly', 'weekly'];
const VALID_TYPES: EmploymentCostWorkerType[] = ['full-time', 'part-time', 'director'];

const CATEGORY_OPTIONS: Array<{ value: EmployerNiCategory; label: string }> = [
  { value: 'A', label: 'Category A — Standard employee (15% over £5,000)' },
  { value: 'M', label: 'Category M — Under 21 (0% up to £50,270 UST)' },
  { value: 'H', label: 'Category H — Apprentice under 25 (0% up to £50,270 UST)' },
  { value: 'V', label: 'Category V — Veteran Year 1 (0% up to £50,270 UST)' },
  { value: 'C', label: 'Category C — Over State Pension age (15% ER)' },
  { value: 'J', label: 'Category J — Deferred NI certificate (15% ER)' },
  { value: 'B', label: 'Category B — Reduced-rate election (15% ER)' },
  { value: 'Z', label: 'Category Z — Under 21 deferred (0% ER to £50,270 UST)' },
];

interface EmployerCostPreset {
  label: string;
  mode: EmploymentCostMode;
  period: NiPayPeriod;
  applyEmploymentAllowance: boolean;
  isSoleDirectorCompany: boolean;
  includeApprenticeshipLevy: boolean;
  rows: CostRowState[];
}

const PRESETS: EmployerCostPreset[] = [
  {
    label: '£30k Full-Time (Min 3% / 5%)',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: false,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Full-time employee',
        grossPay: '30000',
        annualBonus: '0',
        employeeCount: '1',
        employmentType: 'full-time',
        isDirector: false,
        category: 'A',
        pensionBasis: 'qualifying-earnings',
        employerPensionPercent: '3',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: false,
        taxableBenefitsAnnual: '0',
        nonTaxableOverheadsAnnual: '0',
      },
    ],
  },
  {
    label: '5 × £30k Team (+ £10.5k EA)',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: true,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Operations team',
        grossPay: '30000',
        annualBonus: '0',
        employeeCount: '5',
        employmentType: 'full-time',
        isDirector: false,
        category: 'A',
        pensionBasis: 'qualifying-earnings',
        employerPensionPercent: '3',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: false,
        taxableBenefitsAnnual: '0',
        nonTaxableOverheadsAnnual: '0',
      },
    ],
  },
  {
    label: '£45k + Salary Sacrifice',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: false,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Senior hire (salary sacrifice)',
        grossPay: '45000',
        annualBonus: '0',
        employeeCount: '1',
        employmentType: 'full-time',
        isDirector: false,
        category: 'A',
        pensionBasis: 'total-salary',
        employerPensionPercent: '5',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: true,
        taxableBenefitsAnnual: '0',
        nonTaxableOverheadsAnnual: '1200',
      },
    ],
  },
  {
    label: '£60k + £3k Benefits (15% 1A)',
    mode: 'single',
    period: 'annual',
    applyEmploymentAllowance: false,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: false,
    rows: [
      {
        id: 'row-1',
        label: 'Manager + BIK package',
        grossPay: '60000',
        annualBonus: '5000',
        employeeCount: '1',
        employmentType: 'full-time',
        isDirector: false,
        category: 'A',
        pensionBasis: 'total-salary',
        employerPensionPercent: '5',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: true,
        taxableBenefitsAnnual: '3000',
        nonTaxableOverheadsAnnual: '1500',
      },
    ],
  },
  {
    label: 'Multi-Role + Levy (£3.5m)',
    mode: 'workforce',
    period: 'annual',
    applyEmploymentAllowance: true,
    isSoleDirectorCompany: false,
    includeApprenticeshipLevy: true,
    rows: [
      {
        id: 'row-1',
        label: 'Directors',
        grossPay: '85000',
        annualBonus: '0',
        employeeCount: '2',
        employmentType: 'director',
        isDirector: true,
        category: 'A',
        pensionBasis: 'total-salary',
        employerPensionPercent: '6',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: true,
        taxableBenefitsAnnual: '2000',
        nonTaxableOverheadsAnnual: '1000',
      },
      {
        id: 'row-2',
        label: 'Core Staff',
        grossPay: '45000',
        annualBonus: '0',
        employeeCount: '72',
        employmentType: 'full-time',
        isDirector: false,
        category: 'A',
        pensionBasis: 'qualifying-earnings',
        employerPensionPercent: '3',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: false,
        taxableBenefitsAnnual: '0',
        nonTaxableOverheadsAnnual: '800',
      },
      {
        id: 'row-3',
        label: 'Apprentices (<25)',
        grossPay: '24000',
        annualBonus: '0',
        employeeCount: '6',
        employmentType: 'full-time',
        isDirector: false,
        category: 'H',
        pensionBasis: 'qualifying-earnings',
        employerPensionPercent: '3',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: false,
        taxableBenefitsAnnual: '0',
        nonTaxableOverheadsAnnual: '600',
      },
    ],
  },
];

function sanitizeParam(val: string | null, fallback: string, min = 0, max = 10_000_000): string {
  if (!val) return fallback;
  const n = Number(val);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return String(n);
}

export function EmployerCostCalculator() {
  const searchParams = useSearchParams();
  const config = getTaxYearConfig('2026-27');

  const qpMode = searchParams.get('mode') as EmploymentCostMode | null;
  const qpPeriod = searchParams.get('period') as NiPayPeriod | null;
  const qpCat = searchParams.get('cat') as EmployerNiCategory | null;
  const qpType = searchParams.get('type') as EmploymentCostWorkerType | null;
  const qpBasis = searchParams.get('basis') as PensionBaseBasis | null;

  const [mode, setMode] = useState<EmploymentCostMode>(
    qpMode === 'workforce' ? 'workforce' : 'single',
  );
  const [period, setPeriod] = useState<NiPayPeriod>(
    qpPeriod && VALID_PERIODS.includes(qpPeriod) ? qpPeriod : 'annual',
  );

  const initialCat: EmployerNiCategory =
    qpCat && VALID_CATEGORIES.includes(qpCat) ? qpCat : 'A';
  const initialType: EmploymentCostWorkerType =
    qpType && VALID_TYPES.includes(qpType) ? qpType : 'full-time';
  const initialBasis: PensionBaseBasis =
    qpBasis === 'total-salary' ? 'total-salary' : 'qualifying-earnings';

  const [rows, setRows] = useState<CostRowState[]>(() => [
    {
      id: 'row-1',
      label: 'Role Group 1',
      grossPay: sanitizeParam(searchParams.get('pay'), '30000', 0, 10_000_000),
      annualBonus: sanitizeParam(searchParams.get('bonus'), '0', 0, 10_000_000),
      employeeCount: sanitizeParam(searchParams.get('count'), '1', 1, 500),
      employmentType: initialType,
      isDirector: initialType === 'director',
      category: initialCat,
      pensionBasis: initialBasis,
      employerPensionPercent: sanitizeParam(searchParams.get('erPct'), '3', 0, 100),
      employeePensionPercent: sanitizeParam(searchParams.get('eePct'), '5', 0, 100),
      usePensionSalarySacrifice: searchParams.get('sac') === '1',
      taxableBenefitsAnnual: sanitizeParam(searchParams.get('bik'), '0', 0, 10_000_000),
      nonTaxableOverheadsAnnual: sanitizeParam(searchParams.get('ovh'), '0', 0, 10_000_000),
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
    return employmentCostSchema.safeParse({
      mode,
      period,
      staffGroups: activeRows.map((row) => ({
        id: row.id,
        label: row.label,
        grossPay: row.grossPay,
        annualBonus: row.annualBonus,
        employeeCount: row.employeeCount,
        employmentType: row.employmentType,
        isDirector: row.isDirector || row.employmentType === 'director',
        category: row.category,
        pensionBasis: row.pensionBasis,
        employerPensionPercent: row.employerPensionPercent,
        employeePensionPercent: row.employeePensionPercent,
        usePensionSalarySacrifice: row.usePensionSalarySacrifice,
        taxableBenefitsAnnual: row.taxableBenefitsAnnual,
        nonTaxableOverheadsAnnual: row.nonTaxableOverheadsAnnual,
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
    return calculateEmploymentCostPayroll({
      mode: data.mode,
      period: data.period,
      staffGroups: data.staffGroups.map((grp) => ({
        id: grp.id,
        label: grp.label,
        grossPayPeriodPence: poundsToPence(grp.grossPay),
        annualBonusPence: poundsToPence(grp.annualBonus),
        employeeCount: grp.employeeCount,
        employmentType: grp.employmentType,
        isDirector: grp.isDirector,
        category: grp.category,
        pensionBasis: grp.pensionBasis,
        employerPensionPercent: grp.employerPensionPercent,
        employeePensionPercent: grp.employeePensionPercent,
        usePensionSalarySacrifice: grp.usePensionSalarySacrifice,
        taxableBenefitsAnnualPence: poundsToPence(grp.taxableBenefitsAnnual),
        nonTaxableOverheadsAnnualPence: poundsToPence(grp.nonTaxableOverheadsAnnual),
      })),
      applyEmploymentAllowance: data.applyEmploymentAllowance,
      isSoleDirectorCompany: data.isSoleDirectorCompany,
      includeApprenticeshipLevy: data.includeApprenticeshipLevy,
      config,
    });
  }, [parsed, config]);

  function updateRow(index: number, patch: Partial<CostRowState>) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function handleAddRow() {
    if (rows.length >= 10) return;
    setRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        label: `Role Group ${prev.length + 1}`,
        grossPay: '30000',
        annualBonus: '0',
        employeeCount: '1',
        employmentType: 'full-time',
        isDirector: false,
        category: 'A',
        pensionBasis: 'qualifying-earnings',
        employerPensionPercent: '3',
        employeePensionPercent: '5',
        usePensionSalarySacrifice: false,
        taxableBenefitsAnnual: '0',
        nonTaxableOverheadsAnnual: '0',
      },
    ]);
  }

  function handleRemoveRow(index: number) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  }

  function applyPreset(preset: EmployerCostPreset) {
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
    const p = rows[0];
    const params = new URLSearchParams({
      mode,
      period,
      pay: p.grossPay,
      bonus: p.annualBonus,
      count: p.employeeCount,
      type: p.employmentType,
      cat: p.category,
      basis: p.pensionBasis,
      erPct: p.employerPensionPercent,
      eePct: p.employeePensionPercent,
      sac: p.usePensionSalarySacrifice ? '1' : '0',
      bik: p.taxableBenefitsAnnual,
      ovh: p.nonTaxableOverheadsAnnual,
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
              Quick UK Hiring Scenarios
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

          <SegmentedToggle<EmploymentCostMode>
            label="Calculation scope"
            value={mode}
            onChange={(nextMode) => {
              setMode(nextMode);
              if (nextMode === 'workforce' && rows.length === 1) {
                setRows((prev) => [
                  { ...prev[0], label: 'Core Role' },
                  {
                    id: 'row-2',
                    label: 'Apprentices (<25)',
                    grossPay: '24000',
                    annualBonus: '0',
                    employeeCount: '2',
                    employmentType: 'full-time',
                    isDirector: false,
                    category: 'H',
                    pensionBasis: 'qualifying-earnings',
                    employerPensionPercent: '3',
                    employeePensionPercent: '5',
                    usePensionSalarySacrifice: false,
                    taxableBenefitsAnnual: '0',
                    nonTaxableOverheadsAnnual: '500',
                  },
                ]);
              }
            }}
            options={[
              { value: 'single', label: 'Single / Identical Role' },
              { value: 'workforce', label: 'Multi-Staff Workforce' },
            ]}
          />

          <SegmentedToggle<NiPayPeriod>
            label="Salary input frequency"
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
                  id="ec-pay"
                  label={`Employee gross ${periodNoun} pay`}
                  prefix="£"
                  value={rows[0].grossPay}
                  onChange={(v) => updateRow(0, { grossPay: v })}
                  placeholder="30000"
                  error={fieldErrors['staffGroups.0.grossPay']}
                />
                <NumberInputField
                  id="ec-count"
                  label="Number of employees"
                  value={rows[0].employeeCount}
                  onChange={(v) => updateRow(0, { employeeCount: v })}
                  step="1"
                  min={1}
                  max={500}
                  hint="Scale from 1 hire up to 500 staff"
                  error={fieldErrors['staffGroups.0.employeeCount']}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  id="ec-type"
                  label="Employment type"
                  value={rows[0].employmentType}
                  onChange={(v) => {
                    const nextType = v as EmploymentCostWorkerType;
                    updateRow(0, {
                      employmentType: nextType,
                      isDirector: nextType === 'director',
                    });
                    if (nextType === 'director' && Number(rows[0].employeeCount) === 1) {
                      setIsSoleDirectorCompany(true);
                    }
                  }}
                  options={[
                    { value: 'full-time', label: 'Full-time employee' },
                    { value: 'part-time', label: 'Part-time employee' },
                    { value: 'director', label: 'Company director (annual NI)' },
                  ]}
                />
                <NumberInputField
                  id="ec-bonus"
                  label="Annual bonus / commission"
                  prefix="£"
                  value={rows[0].annualBonus}
                  onChange={(v) => updateRow(0, { annualBonus: v })}
                  error={fieldErrors['staffGroups.0.annualBonus']}
                />
              </div>

              <SelectField
                id="ec-cat"
                label="National Insurance category letter"
                value={rows[0].category}
                onChange={(v) => updateRow(0, { category: v as EmployerNiCategory })}
                options={CATEGORY_OPTIONS}
                hint={NI_CATEGORY_METADATA[rows[0].category].description}
              />

              <SegmentedToggle<PensionBaseBasis>
                label="Workplace pension earnings basis"
                value={rows[0].pensionBasis}
                onChange={(v) => updateRow(0, { pensionBasis: v })}
                options={[
                  { value: 'qualifying-earnings', label: 'Qualifying (£6,240–£50,270)' },
                  { value: 'total-salary', label: 'Total Gross Salary' },
                ]}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <NumberInputField
                  id="ec-er-pension"
                  label="Employer pension %"
                  suffix="%"
                  value={rows[0].employerPensionPercent}
                  onChange={(v) => updateRow(0, { employerPensionPercent: v })}
                  hint="Statutory min: 3%"
                  error={fieldErrors['staffGroups.0.employerPensionPercent']}
                />
                <NumberInputField
                  id="ec-ee-pension"
                  label="Employee pension %"
                  suffix="%"
                  value={rows[0].employeePensionPercent}
                  onChange={(v) => updateRow(0, { employeePensionPercent: v })}
                  hint="Statutory min total: 8% (5% + 3%)"
                  error={fieldErrors['staffGroups.0.employeePensionPercent']}
                />
              </div>

              <CheckboxField
                id="ec-sacrifice"
                label="Use pension salary sacrifice (salary exchange)"
                hint="Reduces NI-able salary before Employer NI is calculated, saving 15% Employer NI on sacrificed employee pension."
                checked={rows[0].usePensionSalarySacrifice}
                onChange={(checked) => updateRow(0, { usePensionSalarySacrifice: checked })}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <NumberInputField
                  id="ec-benefits"
                  label="Taxable benefits in kind (annual)"
                  prefix="£"
                  value={rows[0].taxableBenefitsAnnual}
                  onChange={(v) => updateRow(0, { taxableBenefitsAnnual: v })}
                  hint="Company car, medical insurance (adds 15% Class 1A NI)"
                  error={fieldErrors['staffGroups.0.taxableBenefitsAnnual']}
                />
                <NumberInputField
                  id="ec-overheads"
                  label="Equipment & overheads (annual)"
                  prefix="£"
                  value={rows[0].nonTaxableOverheadsAnnual}
                  onChange={(v) => updateRow(0, { nonTaxableOverheadsAnnual: v })}
                  hint="Laptop, software, training, desk (0% NI)"
                  error={fieldErrors['staffGroups.0.nonTaxableOverheadsAnnual']}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Workforce Roles ({rows.length}/10)
                </p>
                {rows.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#006B4E] bg-white px-3 py-1.5 text-xs font-semibold text-[#006B4E] hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Role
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
                      <label htmlFor={`ec-row-label-${idx}`} className="sr-only">
                        Role group {idx + 1} label
                      </label>
                      <input
                        id={`ec-row-label-${idx}`}
                        type="text"
                        value={row.label}
                        onChange={(e) => updateRow(idx, { label: e.target.value })}
                        placeholder={`Role Group ${idx + 1}`}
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
                      id={`ec-row-pay-${idx}`}
                      label={`${periodNoun} pay per person`}
                      prefix="£"
                      value={row.grossPay}
                      onChange={(v) => updateRow(idx, { grossPay: v })}
                      error={fieldErrors[`staffGroups.${idx}.grossPay`]}
                    />
                    <NumberInputField
                      id={`ec-row-count-${idx}`}
                      label="Headcount"
                      value={row.employeeCount}
                      onChange={(v) => updateRow(idx, { employeeCount: v })}
                      step="1"
                      min={1}
                      max={500}
                      error={fieldErrors[`staffGroups.${idx}.employeeCount`]}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <SelectField
                      id={`ec-row-cat-${idx}`}
                      label="NI cat"
                      value={row.category}
                      onChange={(v) =>
                        updateRow(idx, { category: v as EmployerNiCategory })
                      }
                      options={CATEGORY_OPTIONS}
                    />
                    <NumberInputField
                      id={`ec-row-erp-${idx}`}
                      label="ER pension %"
                      suffix="%"
                      value={row.employerPensionPercent}
                      onChange={(v) => updateRow(idx, { employerPensionPercent: v })}
                      error={fieldErrors[`staffGroups.${idx}.employerPensionPercent`]}
                    />
                    <NumberInputField
                      id={`ec-row-ovh-${idx}`}
                      label="Overheads (£/yr)"
                      prefix="£"
                      value={row.nonTaxableOverheadsAnnual}
                      onChange={(v) => updateRow(idx, { nonTaxableOverheadsAnnual: v })}
                      error={fieldErrors[`staffGroups.${idx}.nonTaxableOverheadsAnnual`]}
                    />
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <CheckboxField
                      id={`ec-row-dir-${idx}`}
                      label="Director (annual NI)"
                      checked={row.isDirector}
                      onChange={(checked) =>
                        updateRow(idx, {
                          isDirector: checked,
                          employmentType: checked ? 'director' : 'full-time',
                        })
                      }
                    />
                    <CheckboxField
                      id={`ec-row-sac-${idx}`}
                      label="Salary sacrifice pension"
                      checked={row.usePensionSalarySacrifice}
                      onChange={(checked) =>
                        updateRow(idx, { usePensionSalarySacrifice: checked })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Shared Employer Allowances & Levy */}
          <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <CheckboxField
              id="ec-ea"
              label="Apply 2026/27 Employment Allowance (up to £10,500/year)"
              hint="Eligible UK employers offset up to £10,500 across total Employer Class 1 NI."
              checked={applyEmploymentAllowance}
              onChange={setApplyEmploymentAllowance}
            />

            <CheckboxField
              id="ec-sole-director"
              label="Single-director company (no other staff paid over £5,000)"
              hint="Single-director limited companies are excluded from claiming Employment Allowance."
              checked={isSoleDirectorCompany}
              onChange={setIsSoleDirectorCompany}
            />

            <CheckboxField
              id="ec-levy"
              label="Include Apprenticeship Levy (0.5% on annual payroll above £3,000,000)"
              hint="Applies statutory £15,000 levy allowance across total annual UK pay bill."
              checked={includeApprenticeshipLevy}
              onChange={setIncludeApprenticeshipLevy}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#006B4E]" aria-hidden="true" />
              <span>100% private — calculated in browser</span>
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
      results={<EmployerCostResults result={result} />}
    />
  );
}
