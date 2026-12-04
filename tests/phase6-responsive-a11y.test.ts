import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function collectFiles(dir: string, ext = '.tsx'): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, ext));
    } else if (entry.name.endsWith(ext) || entry.name.endsWith('.ts')) {
      out.push(full);
    }
  }
  return out;
}

function relativeLuminance(hex: string): number {
  const parts = hex.match(/\w\w/g) ?? [];
  const [r, g, b] = parts.map((part) => {
    const val = parseInt(part, 16) / 255;
    return val <= 0.03928 ? val / 12.92 : ((val + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('Phase 6: Responsive Layout & Accessibility Standards', () => {
  const rootDir = path.join(import.meta.dirname, '..');
  const uiFiles = [
    ...collectFiles(path.join(rootDir, 'app')),
    ...collectFiles(path.join(rootDir, 'components')),
  ];

  it('uses no window.alert or window.open calls in app/ or components/', () => {
    for (const file of uiFiles) {
      const source = fs.readFileSync(file, 'utf8');
      expect(source.includes('window.alert('), `Disallowed window.alert in ${file}`).toBe(false);
      expect(source.includes('window.open('), `Disallowed window.open in ${file}`).toBe(false);
    }
  });

  it('eliminates low-contrast #0F9D8A text classes in favour of WCAG AA #0B7A6B', () => {
    for (const file of uiFiles) {
      const source = fs.readFileSync(file, 'utf8');
      expect(
        source.includes('text-[#0F9D8A]'),
        `Low-contrast text-[#0F9D8A] found in ${file}`,
      ).toBe(false);
    }
  });

  it('meets WCAG 2.1 AA >= 4.5:1 contrast ratio on all active text/surface palette pairs', () => {
    const pairs: Array<[string, string]> = [
      ['#17324D', '#FFFFFF'],
      ['#17324D', '#F8FAFC'],
      ['#172033', '#FFFFFF'],
      ['#172033', '#F8FAFC'],
      ['#64748B', '#FFFFFF'],
      ['#64748B', '#F8FAFC'],
      ['#2563EB', '#FFFFFF'],
      ['#2563EB', '#F8FAFC'],
      ['#FFFFFF', '#2563EB'],
      ['#FFFFFF', '#17324D'],
      ['#0B7A6B', '#FFFFFF'],
      ['#0B7A6B', '#F8FAFC'],
      ['#5EEAD4', '#17324D'],
      ['#92400E', '#FFFBEB'],
      ['#DC2626', '#FFFFFF'],
    ];

    for (const [fg, bg] of pairs) {
      expect(
        contrastRatio(fg, bg),
        `WCAG AA failure for ${fg} on ${bg}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('enforces accessible form bindings, touch targets, and non-overflowing segmented toggles', () => {
    const formFields = fs.readFileSync(
      path.join(rootDir, 'components/calculators/FormFields.tsx'),
      'utf8',
    );
    expect(formFields.includes('aria-invalid')).toBe(true);
    expect(formFields.includes('aria-describedby')).toBe(true);
    expect(formFields.includes('role="alert"')).toBe(true);
    expect(formFields.includes('aria-pressed')).toBe(true);
    expect(formFields.includes('min-h-[44px]')).toBe(true);
    // SegmentedToggle buttons must wrap cleanly on 320px viewports (no whitespace-nowrap)
    const segmentedSlice = formFields.slice(
      formFields.indexOf('export function SegmentedToggle'),
      formFields.indexOf('interface CheckboxFieldProps'),
    );
    expect(segmentedSlice.includes('whitespace-nowrap')).toBe(false);

    const resultBreakdown = fs.readFileSync(
      path.join(rootDir, 'components/calculators/ResultBreakdown.tsx'),
      'utf8',
    );
    expect(resultBreakdown.includes('aria-live="polite"')).toBe(true);
    expect(resultBreakdown.includes('overflow-x-auto')).toBe(true);
  });
});
