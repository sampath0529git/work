import { describe, expect, it } from 'vitest';
import {
  BLOG_CATEGORIES,
  CALCULATORS,
  CATEGORIES,
  STATIC_ROUTES,
  getCalculatorsByCategory,
} from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  getAvailableTaxYears,
  getDefaultTaxYearId,
  isSupportedTaxYear,
} from '@/lib/tax/registry';

describe('Phase 1 Architecture & Route Integrity', () => {
  it('defines all 5 calculator categories and 22 calculator definitions (21 core + 1 optional NHS)', () => {
    expect(CATEGORIES).toHaveLength(5);
    expect(CALCULATORS).toHaveLength(22);

    const activeCore = CALCULATORS.filter((c) => c.status === 'active');
    expect(activeCore).toHaveLength(21);

    const optional = CALCULATORS.filter((c) => c.status === 'optional-pending-verification');
    expect(optional.map((c) => c.id)).toEqual(['nhs-salary']);
  });

  it('uses unique canonical trailing-slash URLs across all routes', () => {
    const allUrls = [
      ...STATIC_ROUTES.map((r) => r.url),
      ...CATEGORIES.map((c) => c.url),
      ...CALCULATORS.map((c) => c.url),
      ...BLOG_CATEGORIES.map((b) => b.url),
    ];

    for (const url of allUrls) {
      expect(url.startsWith('/')).toBe(true);
      expect(url.endsWith('/')).toBe(true);
    }

    expect(new Set(allUrls).size).toBe(allUrls.length);
  });

  it('keeps category calculator lists consistent with calculator category memberships', () => {
    for (const category of CATEGORIES) {
      const assigned = getCalculatorsByCategory(category.slug).map((c) => c.id);
      expect(assigned.sort()).toEqual([...category.calculatorIds].sort());
    }
  });

  it('maps every category, core static page, and calculator in KEYWORD_MAP with no Sinhala text or duplicate primary keywords', () => {
    const expectedIds = [
      'home',
      'directory',
      ...CATEGORIES.map((c) => c.slug),
      ...CALCULATORS.map((c) => c.id),
    ];

    for (const id of expectedIds) {
      expect(KEYWORD_MAP[id]).toBeDefined();
      expect(KEYWORD_MAP[id].primaryKeyword.trim().length).toBeGreaterThan(0);
      expect(KEYWORD_MAP[id].seoTitle.trim().length).toBeGreaterThan(0);
      expect(KEYWORD_MAP[id].metaDescription.trim().length).toBeGreaterThan(0);
    }

    const primaryKeywords = Object.values(KEYWORD_MAP).map((spec) =>
      spec.primaryKeyword.toLowerCase().trim(),
    );
    expect(new Set(primaryKeywords).size).toBe(primaryKeywords.length);

    // Ensure no Sinhala characters (\u0D80-\u0DFF) exist anywhere in keyword metadata
    const serialized = JSON.stringify(KEYWORD_MAP);
    expect(/[\u0D80-\u0DFF]/.test(serialized)).toBe(false);
  });

  it('configures 2026-27 as the active default tax year in the extensible registry', () => {
    const available = getAvailableTaxYears();
    expect(available).toHaveLength(1);
    expect(available[0].id).toBe('2026-27');
    expect(getDefaultTaxYearId()).toBe('2026-27');
    expect(isSupportedTaxYear('2026-27')).toBe(true);
    expect(isSupportedTaxYear('2024-25')).toBe(false);
  });
});
