'use client';

import { RotateCcw } from 'lucide-react';
import { getAvailableTaxYears } from '@/lib/tax/registry';
import type { TaxYearId } from '@/lib/tax/types';

interface FieldWrapperProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

export function FieldWrapper({ id, label, hint, error, children }: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-[#172033]">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-[#475569]">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}
    </div>
  );
}

interface NumberInputFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
  step?: string;
  min?: number;
  max?: number;
  hint?: string;
  error?: string;
  placeholder?: string;
}

export function NumberInputField({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
  step = 'any',
  min = 0,
  max,
  hint,
  error,
  placeholder,
}: NumberInputFieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error}>
      <div className="relative flex items-center">
        {prefix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-sm font-medium text-[#475569]"
          >
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className={`h-11 w-full rounded-lg border bg-white font-mono text-sm tabular-nums text-[#172033] placeholder:text-[#475569] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007958]/25 ${
            error
              ? 'border-[#DC2626] focus:border-[#DC2626]'
              : 'border-[#E2E8F0] focus:border-[#007958]'
          } ${prefix ? 'pl-8' : 'pl-3.5'} ${suffix ? 'pr-12' : 'pr-3.5'}`}
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 text-xs font-medium text-[#475569]"
          >
            {suffix}
          </span>
        )}
      </div>
    </FieldWrapper>
  );
}

interface TextInputFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
}

export function TextInputField({
  id,
  label,
  value,
  onChange,
  hint,
  error,
  placeholder,
}: TextInputFieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-[#172033] placeholder:text-[#475569] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007958]/25 ${
          error
            ? 'border-[#DC2626] focus:border-[#DC2626]'
            : 'border-[#E2E8F0] focus:border-[#007958]'
        }`}
      />
    </FieldWrapper>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  hint?: string;
  error?: string;
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  hint,
  error,
}: SelectFieldProps) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:border-[#007958] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007958]/25"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}

interface SegmentedToggleProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
}

export function SegmentedToggle<T extends string>({
  label,
  value,
  onChange,
  options,
}: SegmentedToggleProps<T>) {
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-[#172033]">{label}</span>
      <div
        role="group"
        aria-label={label}
        className={`grid gap-1 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-1 ${
          options.length >= 4
            ? 'grid-cols-2 sm:grid-cols-4'
            : options.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-1 min-[380px]:grid-cols-2'
        }`}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={active}
              className={`min-h-[44px] rounded-md px-3 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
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
  );
}

interface CheckboxFieldProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}

export function CheckboxField({ id, label, checked, onChange, hint }: CheckboxFieldProps) {
  return (
    <div className="flex min-h-[44px] items-start gap-3 py-1.5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#E2E8F0] accent-[#007958] focus:ring-2 focus:ring-[#007958]/25"
      />
      <div className="space-y-0.5">
        <label htmlFor={id} className="block cursor-pointer text-sm font-medium text-[#172033]">
          {label}
        </label>
        {hint && <p className="text-xs text-[#475569]">{hint}</p>}
      </div>
    </div>
  );
}

interface FormActionsBarProps {
  onReset: () => void;
  taxYearId?: TaxYearId;
  onTaxYearChange?: (yearId: TaxYearId) => void;
}

export function FormHeaderBar({
  onReset,
  taxYearId = '2026-27',
  onTaxYearChange,
}: FormActionsBarProps) {
  const years = getAvailableTaxYears();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
      <div className="flex items-center gap-2">
        <label htmlFor="tax-year-select" className="text-xs font-semibold text-[#475569]">
          Tax year
        </label>
        <select
          id="tax-year-select"
          value={taxYearId}
          onChange={(e) => onTaxYearChange?.(e.target.value as TaxYearId)}
          disabled={years.length <= 1}
          className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-[#F4F7FA] px-3 text-xs font-semibold text-[#172033] disabled:opacity-90"
        >
          {years.map((y) => (
            <option key={y.id} value={y.id}>
              {y.id.replace('-', '/')}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F4F7FA] transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8]"
      >
        <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Reset</span>
      </button>
    </div>
  );
}
